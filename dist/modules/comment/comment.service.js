"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const notification_enum_js_1 = require("../../common/enum/notification.enum.js");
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
    async createComment(user, { params: { id }, body: { content }, file }) {
        const commentId = (0, utils_1.generateObjectId)();
        const post = await this.postRepository.findById({ id: (0, utils_1.toObjectID)(id) });
        if (!post) {
            throw new exception_1.BadRequestException("Post not found.");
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
        await Promise.all([
            this.notificationRepository.createOne({
                data: {
                    senderId: user._id,
                    recipientId: post.createdBy,
                    typeNotification: notification_enum_js_1.NotificationTypeEnum.COMMENT_POST,
                    targetId: post._id
                }
            }),
            this.notificationService.sendNotifications({
                tokens: await this.notificationService.getFCMsByUser({ userId: post.createdBy }),
                notification: {
                    title: `${user.firstName} ${user.lastName} commented on your post.`,
                    body: content || "Commented on your post.",
                }
            })
        ]);
        return comment;
    }
    async getCommentsPost({ page, limit, id }) {
        const comments = await this.postRepository.paginate({
            filter: { _id: id },
            options: {
                populate: [
                    {
                        path: "createdBy",
                        select: this.selectsUser()
                    },
                    {
                        path: "comments",
                        populate: {
                            path: "createdBy",
                            select: this.selectsUser()
                        }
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
                populate: {
                    path: "createdBy",
                    select: this.selectsUser()
                }
            }
        });
        if (!comment)
            throw new exception_1.BadRequestException("Comment not found.");
        return comment;
    }
    async updateComment(user, { body: { content }, params: { id }, file }) {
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
                content,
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
        const isCommentOwner = comment.createdBy.toString() === user._id.toString();
        const post = comment.postId;
        const isPostOwner = post.createdBy.toString() === user._id.toString();
        if (!isCommentOwner && !isPostOwner) {
            throw new exception_1.ForbiddenException("You are not authorized to delete this comment");
        }
        const deletedComment = await this.commentRepository.findOneAndDelete({ filter: { _id: id } });
        if (deletedComment?.attachment) {
            await this.cloudService.deleteAsset({ Key: deletedComment.attachment });
        }
        return deletedComment;
    }
}
exports.default = new CommentService();
