"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exception_1 = require("../../common/exception");
const service_1 = require("../../common/service");
const database_1 = require("../../database");
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
class PostService {
    postRepository;
    commentRepository;
    userRepository;
    cloudService;
    notificationService;
    notificationRepository;
    constructor() {
        this.postRepository = database_1.postRepository;
        this.commentRepository = database_1.commentRepository;
        this.userRepository = database_1.userRepository;
        this.cloudService = service_1.cloudService;
        this.notificationRepository = database_1.notificationRepository;
        this.notificationService = service_1.notificationService;
    }
    selectsUser() {
        return "_id firstName lastName image coverImage isPrivate";
    }
    async checkMentions(mentions) {
        if (!mentions.length)
            return;
        const mentionedUsers = await this.userRepository.find({
            filter: { _id: { $in: mentions } }
        });
        if (mentionedUsers?.length !== mentions.length) {
            throw new exception_1.NotFoundException("One or more mentioned users do not exist.");
        }
    }
    checkRemoveMentions(currentMentions, removeMentions) {
        if (!removeMentions.length)
            return;
        const currentMentionsSet = new Set(currentMentions.map(id => id.toString()));
        const invalidMentions = removeMentions.filter(id => !currentMentionsSet.has(id));
        if (invalidMentions.length) {
            throw new exception_1.BadRequestException("One or more users are not mentioned in this post.");
        }
    }
    async createPost(user, { content, allowShare, mentions, privacy, allowComments }, files) {
        await this.checkMentions(mentions ?? []);
        const postId = (0, utils_1.generateObjectId)();
        const attachments = files?.length
            ? await this.cloudService.uploadAssets({
                files: files,
                path: `Posts/${postId.toString()}`
            })
            : [];
        const post = await this.postRepository.createOne({
            data: {
                _id: postId,
                createdBy: user._id,
                content,
                allowShare,
                allowComments,
                mentions,
                privacy,
                attachments
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Failed to create post.");
        }
        if (mentions?.length) {
            const contentNotification = `${user.firstName} ${user.lastName} mentioned you in a post.`;
            await this.notificationRepository.create({
                data: mentions.map(mention => ({
                    senderId: user._id,
                    recipientId: (0, utils_1.toObjectId)(mention),
                    typeNotification: enum_1.NotificationTypeEnum.MENTION_POST,
                    targetId: postId,
                    contentNotification
                }))
            });
            const tokens = await this.notificationService.getFCMsByUsers({
                userIds: mentions
            });
            if (tokens.length) {
                await this.notificationService.sendNotifications({
                    tokens,
                    notification: { title: "New Mention", body: contentNotification }
                });
            }
        }
        return post;
    }
    async getPosts(user, { page, limit }) {
        const posts = await this.postRepository.paginate({
            filter: { createdBy: user._id },
            options: {
                populate: [
                    {
                        path: "createdBy",
                        select: this.selectsUser(),
                    },
                    {
                        path: "comments",
                        populate: [
                            {
                                path: "replies",
                                populate: { path: "createdBy", select: this.selectsUser() },
                                perDocumentLimit: 1
                            },
                            { path: "createdBy", select: this.selectsUser() }
                        ]
                    }
                ],
                sort: { createdAt: -1 }
            },
            select: "",
            limit,
            page
        });
        return posts;
    }
    async getPost({ id }) {
        const post = await this.postRepository.findById({
            id,
            options: {
                populate: [
                    {
                        path: "createdBy",
                        select: this.selectsUser(),
                    },
                    {
                        path: "comments",
                        populate: [
                            {
                                path: "replies",
                                populate: { path: "createdBy", select: this.selectsUser(), },
                                perDocumentLimit: 1
                            },
                            { path: "createdBy", select: this.selectsUser(), }
                        ]
                    }
                ],
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found.");
        }
        return post;
    }
    async updatePost(user, { content, allowShare, privacy, allowComments, mentions, removeAttachments, removeMentions }, { id }, files) {
        const post = await this.postRepository.findOne({
            filter: { _id: id, createdBy: user._id }
        });
        if (!post) {
            throw new exception_1.NotFoundException("Post not found or you are not authorized to update this post.");
        }
        this.checkRemoveMentions(post.mentions ?? [], removeMentions ?? []);
        const currentMentionsCount = post.mentions?.length ?? 0;
        const finalMentionsCount = currentMentionsCount
            - (removeMentions?.length ?? 0)
            + (mentions?.filter(id => !post.mentions?.some(currentId => currentId.toString() === id)).length ?? 0);
        if (finalMentionsCount > 5) {
            throw new exception_1.BadRequestException("Maximum 5 mentions allowed.");
        }
        await this.checkMentions(mentions ?? []);
        removeAttachments = removeAttachments?.filter(ele => post.attachments?.includes(ele));
        const attachmentsCount = (post.attachments?.length ?? 0)
            - (removeAttachments?.length ?? 0)
            + (files?.length ?? 0);
        if (attachmentsCount > 3) {
            throw new exception_1.BadRequestException("Total attachments cannot exceed 3.");
        }
        const postContent = content ?? post.content;
        if (!postContent?.length && !attachmentsCount) {
            throw new exception_1.BadRequestException("Post must have content or attachments.");
        }
        const attachments = files?.length ?
            await this.cloudService.uploadAssets({
                files: files,
                path: `Posts/${post._id.toString()}`
            })
            : undefined;
        const updatedPost = await this.postRepository.findOneAndUpdate({
            filter: { _id: post._id, createdBy: user._id },
            update: [
                {
                    $set: {
                        content: postContent,
                        allowShare: allowShare ?? post.allowShare,
                        privacy: privacy ?? post.privacy,
                        allowComments: allowComments ?? post.allowComments,
                        mentions: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        { $ifNull: ["$mentions", []] },
                                        removeMentions?.map(id => (0, utils_1.toObjectId)(id)) ?? []
                                    ]
                                },
                                mentions?.map(id => (0, utils_1.toObjectId)(id)) ?? []
                            ]
                        },
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        { $ifNull: ["$attachments", []] },
                                        removeAttachments ?? []
                                    ]
                                },
                                attachments ?? []
                            ]
                        }
                    }
                }
            ]
        });
        if (!updatedPost) {
            throw new exception_1.NotFoundException("Post update failed.");
        }
        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments });
        }
        return {
            updatedPost,
            content,
            allowShare,
            privacy,
            allowComments,
            mentions,
            removeAttachments,
            removeMentions
        };
    }
    async deletePost(user, { id }) {
        const deletedPost = await this.postRepository.findOneAndDelete({
            filter: {
                _id: id,
                createdBy: user._id
            }
        });
        if (!deletedPost) {
            throw new exception_1.BadRequestException("Post not found or you are not authorized to delete this post.");
        }
        await Promise.all([
            ...(deletedPost.attachments?.length ?
                [this.cloudService.deleteAssets({ Keys: deletedPost.attachments })]
                : []),
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedPost._id.toString()}` }),
            this.commentRepository.deleteMany({ filter: { postId: deletedPost._id } }),
            this.notificationRepository.deleteMany({ filter: { targetId: deletedPost._id } })
        ]);
        return deletedPost;
    }
    async toggleReaction(user, { id }, { reaction }) {
        const post = await this.postRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(id)
            },
            projection: { reactions: { $elemMatch: { createdBy: user._id } } }
        });
        if (!post) {
            throw new exception_1.NotFoundException("Post not found.");
        }
        const existingReaction = post?.reactions?.[0]?.reaction;
        let update;
        let message;
        let status;
        if (!existingReaction) {
            update = {
                $push: {
                    reactions: { createdBy: user._id, reaction }
                }
            };
            message = "Reaction added successfully.";
            status = 201;
        }
        else if (existingReaction === reaction) {
            update = {
                $pull: {
                    reactions: { createdBy: user._id }
                }
            };
            message = "Reaction removed successfully.";
            status = 200;
        }
        else {
            update = {
                $set: {
                    "reactions.$.reaction": reaction
                }
            };
            message = "Reaction updated successfully.";
            status = 200;
        }
        const result = await this.postRepository.updateOne({
            filter: {
                _id: (0, utils_1.toObjectId)(id),
                ...(existingReaction ? { "reactions.createdBy": user._id } : {})
            },
            update
        });
        return { result, message, status };
    }
}
exports.default = new PostService();
