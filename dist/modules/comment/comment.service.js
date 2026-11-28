"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../../common/enum");
const exception_1 = require("../../common/exception");
const service_1 = require("../../common/service");
const utils_1 = require("../../common/utils");
const database_1 = require("../../database");
class CommentService {
    commentRepository;
    postRepository;
    cloudService;
    notificationService;
    notificationRepository;
    constructor() {
        this.commentRepository = database_1.commentRepository;
        this.postRepository = database_1.postRepository;
        this.cloudService = service_1.cloudService;
        this.notificationRepository = database_1.notificationRepository;
        this.notificationService = service_1.notificationService;
    }
    selectsUser() {
        return "_id firstName lastName image coverImage isPrivate";
    }
    async createComment(user, { id }, { content }, file) {
        const commentId = (0, utils_1.generateObjectId)();
        const post = await this.postRepository.findOne({
            filter: { _id: (0, utils_1.toObjectId)(id), allowComments: true }
        });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found or comments are not allowed.");
        }
        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file,
                path: `Comments/${id}/${commentId.toString()}`
            })
            : undefined;
        const comment = await this.commentRepository.createOne({
            data: {
                _id: commentId,
                postId: id,
                createdBy: user._id,
                content,
                attachment
            }
        });
        if (user._id.toString() !== post.createdBy.toString()) {
            const tokens = await this.notificationService.getFCMsByUser({
                userId: post.createdBy
            });
            await Promise.all([
                this.notificationRepository.createOne({
                    data: {
                        senderId: user._id,
                        recipientId: post.createdBy,
                        typeNotification: enum_1.NotificationTypeEnum.COMMENT_POST,
                        targetId: post._id,
                        contentNotification: "Commented on your post."
                    }
                }),
                this.notificationService.sendNotifications({
                    tokens,
                    notification: {
                        title: `${user.firstName} ${user.lastName} commented on your post.`,
                        body: content || "Commented on your post."
                    }
                })
            ]);
        }
        return comment;
    }
    async getCommentsPost({ page, limit, id }) {
        const comments = await this.commentRepository.paginate({
            filter: { postId: id },
            options: {
                populate: [
                    {
                        path: "createdBy",
                        select: this.selectsUser()
                    },
                    {
                        path: "replies",
                        perDocumentLimit: 1
                    }
                ]
            },
            select: "",
            limit,
            page
        });
        return comments;
    }
    async getComment({ id }) {
        const comment = await this.commentRepository.findById({
            id,
            options: {
                populate: [
                    { path: "createdBy", select: this.selectsUser() },
                    {
                        path: "replies",
                        populate: { path: "createdBy", select: this.selectsUser() },
                    }
                ]
            }
        });
        if (!comment)
            throw new exception_1.BadRequestException("Comment not found.");
        return comment;
    }
    async updateComment(user, content, { id }, file) {
        const comment = await this.commentRepository.findOne({ filter: { _id: id, createdBy: user._id } });
        if (!comment) {
            throw new exception_1.BadRequestException("Comment not found or you are not authorized to update this comment.");
        }
        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file,
                path: `Comments/${comment.postId.toString()}/${comment._id.toString()}`
            })
            : undefined;
        const updatedComment = await this.commentRepository.findOneAndUpdate({
            filter: { _id: id, createdBy: user._id },
            update: {
                content: content ?? comment.content,
                attachment: attachment ?? comment.attachment
            }
        });
        if (attachment && comment.attachment) {
            await this.cloudService.deleteAsset({ Key: comment.attachment });
        }
        return updatedComment;
    }
    async deleteComment(user, { id }) {
        const comment = await this.commentRepository.findById({
            id,
            options: {
                populate: {
                    path: 'postId',
                    select: 'createdBy'
                }
            }
        });
        if (!comment) {
            throw new exception_1.NotFoundException("Comment not found.");
        }
        const post = await this.postRepository.findById({ id: comment.postId });
        const isCommentOwner = comment.createdBy.toString() === user._id.toString();
        const isPostOwner = post?.createdBy.toString() === user._id.toString();
        if (!isCommentOwner && !isPostOwner) {
            throw new exception_1.ForbiddenException("You are not authorized to delete this comment");
        }
        const deletedComment = await this.commentRepository.findOneAndDelete({ filter: { _id: id } });
        if (!deletedComment) {
            throw new exception_1.NotFoundException("Comment not found or already deleted.");
        }
        await Promise.all([
            ...(deletedComment?.attachment?.length ?
                [this.cloudService.deleteAsset({ Key: deletedComment.attachment })]
                : []),
            this.commentRepository.deleteMany({ filter: { parentId: deletedComment._id } }),
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedComment.postId.toString()}/${deletedComment._id.toString()}` }),
        ]);
        return deletedComment;
    }
    async toggleReaction(user, { id }, { reaction }) {
        const comment = await this.commentRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(id)
            },
            projection: {
                reactions: {
                    $elemMatch: { createdBy: user._id }
                }
            }
        });
        if (!comment) {
            throw new exception_1.NotFoundException("Comment not found.");
        }
        const existingReaction = comment?.reactions?.[0]?.reaction;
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
        const result = await this.commentRepository.updateOne({
            filter: {
                _id: (0, utils_1.toObjectId)(id),
                ...(existingReaction ? { "reactions.createdBy": user._id } : {})
            },
            update
        });
        return { result, message, status };
    }
    async createReply(user, { id }, { content }, file) {
        const comment = await this.commentRepository.findOne({
            filter: { _id: id }
        });
        if (!comment) {
            throw new exception_1.BadRequestException("Comment not found.");
        }
        const replayId = (0, utils_1.generateObjectId)();
        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file,
                path: `Comments/${comment.postId.toString()}/${comment._id.toString()}/${replayId.toString()}`
            })
            : undefined;
        const reply = await this.commentRepository.createOne({
            data: {
                _id: replayId,
                parentId: comment._id,
                content,
                attachment,
                createdBy: user._id,
                postId: comment.postId,
            }
        });
        if (user._id.toString() !== comment.createdBy.toString()) {
            const tokens = await this.notificationService.getFCMsByUser({
                userId: comment.createdBy
            });
            await Promise.all([
                this.notificationRepository.createOne({
                    data: {
                        senderId: user._id,
                        recipientId: comment.createdBy,
                        typeNotification: enum_1.NotificationTypeEnum.REPLY_COMMENT,
                        targetId: reply.parentId,
                        contentNotification: "Replied to your comment."
                    }
                }),
                this.notificationService.sendNotifications({
                    tokens,
                    notification: {
                        title: `${user.firstName} ${user.lastName} replied to your comment.`,
                        body: "Replied to your comment."
                    }
                })
            ]);
        }
        return reply;
    }
    async updateReply(user, { id }, { content }, file) {
        const reply = await this.commentRepository.findOne({
            filter: { _id: (0, utils_1.toObjectId)(id), createdBy: user._id }
        });
        if (!reply) {
            throw new exception_1.BadRequestException("Reply not found or you are not authorized to update this reply.");
        }
        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file,
                path: `Comments/${reply.postId.toString()}/${reply.parentId?.toString()}/${reply._id.toString()}`
            })
            : undefined;
        const updatedReply = await this.commentRepository.findOneAndUpdate({
            filter: {
                createdBy: user._id,
                _id: (0, utils_1.toObjectId)(id)
            },
            update: {
                content: content ?? reply.content,
                attachment: attachment ?? reply.attachment
            }
        });
        if (attachment && reply.attachment) {
            await this.cloudService.deleteAsset({ Key: reply.attachment });
        }
        return updatedReply;
    }
    async deleteReply(user, { id }) {
        const reply = await this.commentRepository.findById({ id });
        if (!reply) {
            throw new exception_1.NotFoundException("Reply not found.");
        }
        const [comment, post] = await Promise.all([
            this.commentRepository.findById({ id: reply.parentId }),
            this.postRepository.findById({ id: reply.postId })
        ]);
        if (!comment || !post) {
            throw new exception_1.NotFoundException("Original comment or post not found.");
        }
        const isReplyOwner = reply.createdBy.toString() === user._id.toString();
        const isCommentOwner = comment.createdBy.toString() === user._id.toString();
        const isPostOwner = post?.createdBy.toString() === user._id.toString();
        if (!isReplyOwner && !isCommentOwner && !isPostOwner) {
            throw new exception_1.ForbiddenException("You are not authorized to delete this reply.");
        }
        const deletedReply = await this.commentRepository.findOneAndDelete({ filter: { _id: id } });
        if (!deletedReply) {
            throw new exception_1.NotFoundException("Reply not found or already deleted.");
        }
        await Promise.all([
            ...(deletedReply?.attachment?.length ?
                [this.cloudService.deleteAsset({ Key: deletedReply.attachment })]
                : []),
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedReply.postId.toString()}/${deletedReply.parentId?.toString()}/${deletedReply._id.toString()}` }),
        ]);
    }
}
exports.default = new CommentService();
