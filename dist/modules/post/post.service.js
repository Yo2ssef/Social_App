"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exception_1 = require("../../common/exception");
const service_1 = require("../../common/service");
const database_1 = require("../../database");
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
class PostService {
    postRepository;
    userRepository;
    cloudService;
    notificationService;
    notificationRepository;
    constructor() {
        this.postRepository = database_1.postRepository;
        this.userRepository = database_1.userRepository;
        this.cloudService = service_1.cloudService;
        this.notificationRepository = database_1.notificationRepository;
        this.notificationService = service_1.notificationService;
    }
    selectsUser() {
        return "_id firstName lastName image coverImage isPrivate";
    }
    async createPost(user, { content, allowShare, mentions, privacy }, { files }) {
        if (mentions?.length) {
            const mentionedUsers = await this.userRepository.find({
                filter: { _id: { $in: mentions } }
            });
            if (mentionedUsers?.length !== mentions.length) {
                throw new exception_1.NotFoundException("One or more mentioned users do not exist.");
            }
        }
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
                mentions,
                privacy,
                attachments
            }
        });
        if (mentions?.length) {
            const contentNotification = `${user.firstName} ${user.lastName} mentioned you in a post.`;
            await this.notificationRepository.create({
                data: mentions.map(mention => ({
                    senderId: user._id,
                    recipientId: (0, utils_1.toObjectID)(mention),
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
                populate: {
                    path: "createdBy",
                    select: this.selectsUser(),
                },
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
                populate: {
                    path: "createdBy",
                    select: this.selectsUser()
                }
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found.");
        }
        return post;
    }
    async updatePost(user, { content, allowShare, privacy }, { id }, files) {
        const post = await this.postRepository.findOne({
            filter: { _id: id, createdBy: user._id.toString() }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found or you are not authorized to update this post.");
        }
        const attachments = files ?
            await this.cloudService.uploadAssets({
                files: files,
                path: `Posts/${id}`
            })
            : undefined;
        const updatedPost = await this.postRepository.findOneAndUpdate({
            filter: { _id: id, createdBy: user._id.toString() },
            update: {
                content,
                allowShare,
                privacy,
                attachments: attachments ?? post.attachments,
            }
        });
        if (attachments && post.attachments?.length) {
            await this.cloudService.deleteAssets({ Keys: post.attachments });
        }
        return updatedPost;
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
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedPost._id.toString()}` })
        ]);
        return deletedPost;
    }
    async addReaction(user, { id }, { reaction }) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: (0, utils_1.toObjectID)(id),
                "reactions.createdBy": { $ne: user._id }
            },
            update: {
                $push: {
                    reactions: { createdBy: user._id, reaction }
                }
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found or reaction already exists.");
        }
        await Promise.all([
            this.notificationRepository.createOne({
                data: {
                    senderId: user._id,
                    recipientId: post.createdBy,
                    typeNotification: enum_1.NotificationTypeEnum.REACTION_POST,
                    targetId: post._id
                }
            }),
            this.notificationService.sendNotifications({
                tokens: await this.notificationService.getFCMsByUser({ userId: post.createdBy }),
                notification: {
                    title: `${user.firstName} ${user.lastName} reacted ${reaction} to your post`,
                    body: "Check it out!",
                }
            })
        ]);
        return post;
    }
    async updateReaction(user, { id }, { reaction }) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: (0, utils_1.toObjectID)(id),
                "reactions.createdBy": user._id
            },
            update: {
                $set: {
                    "reactions.$.reaction": reaction
                }
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found or reaction does not exist.");
        }
        return post;
    }
    async deleteReaction(user, { id }) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: (0, utils_1.toObjectID)(id),
                "reactions.createdBy": user._id
            },
            update: {
                $pull: {
                    reactions: {
                        createdBy: user._id
                    }
                }
            }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found or reaction does not exist.");
        }
        return post;
    }
}
exports.default = new PostService();
