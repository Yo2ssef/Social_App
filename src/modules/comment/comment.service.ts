import { NotificationTypeEnum } from '../../common/enum/notification.enum.js';
import { BadRequestException, ForbiddenException, NotFoundException } from '../../common/exception';
import { IPaginate } from '../../common/interface';
import { cloudService, CloudService, notificationService, NotificationService } from '../../common/service';
import { FileType, ObjectIdType } from '../../common/types';
import { generateObjectId, toObjectID } from '../../common/utils';
import { HComment, HPost, HUser, postRepository, PostRepository, CommentRepository, commentRepository, notificationRepository, NotificationRepository } from '../../database';
import { CreateCommentDto, GetCommentsPostDto, UpdateCommentDto } from './dto';
class CommentService {
    private readonly commentRepository: CommentRepository;
    private readonly postRepository: PostRepository;
    private readonly cloudService: CloudService;
    private readonly notificationService: NotificationService;
    private readonly notificationRepository: NotificationRepository;
    constructor() {
        this.commentRepository = commentRepository;
        this.postRepository = postRepository;
        this.cloudService = cloudService;
        this.notificationRepository = notificationRepository
        this.notificationService = notificationService;
    }
    private selectsUser(): string {
        return "_id firstName lastName image coverImage isPrivate"
    }

    async createComment(user: HUser, { params: { id }, body: { content }, file }: CreateCommentDto): Promise<HComment> {
        const commentId = generateObjectId();
        const post = await this.postRepository.findById({ id: toObjectID(id) });
        if (!post) {
            throw new BadRequestException("Post not found.");
        }

        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file as FileType,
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
        })
        await Promise.all([
            this.notificationRepository.createOne({
                data: {
                    senderId: user._id,
                    recipientId: post.createdBy,
                    typeNotification: NotificationTypeEnum.COMMENT_POST,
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
        ])
        return comment
    }

    async getCommentsPost({ page, limit, id }: GetCommentsPostDto["query"]): Promise<IPaginate<HPost>> {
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
        })
        return comments
    }

    async getComment({ id }: { id: ObjectIdType }): Promise<HComment> {
        const comment = await this.commentRepository.findById({
            id,
            options: {
                populate: {
                    path: "createdBy",
                    select: this.selectsUser()
                }
            }
        })
        if (!comment) throw new BadRequestException("Comment not found.");
        return comment
    }

    async updateComment(
        user: HUser,
        {
            body: { content },
            params: { id },
            file
        }: UpdateCommentDto) {

        const comment = await this.commentRepository.findOne({ filter: { _id: id, createdBy: user._id } });
        if (!comment) {
            throw new BadRequestException("Comment not found or you are not authorized to update this comment.");
        }
        const attachment = file ?
            await this.cloudService.uploadAsset({
                file: file as FileType,
                path: `Comments/${comment.postId.toString()}/${comment._id.toString()}`
            })
            : undefined;

        const updatedComment = await this.commentRepository.findOneAndUpdate({
            filter: { _id: id, createdBy: user._id },
            update: {
                content,
                attachment: attachment ?? comment.attachment
            }
        })
        if (attachment && comment.attachment) {
            await this.cloudService.deleteAsset({ Key: comment.attachment as string });
        }
        return updatedComment
    }

    async deleteComment(user: HUser, { id }: { id: ObjectIdType }) {
        const comment = await this.commentRepository.findById({
            id,
            options: {
                populate: {
                    path: 'postId',
                    select: 'createdBy'
                }
            }
        })
        if (!comment) {
            throw new NotFoundException("Comment not found.");
        }
        const isCommentOwner = comment.createdBy.toString() === user._id.toString();
        const post = comment.postId as unknown as { _id: ObjectIdType; createdBy: ObjectIdType; };
        const isPostOwner = post.createdBy.toString() === user._id.toString();
        if (!isCommentOwner && !isPostOwner) {
            throw new ForbiddenException("You are not authorized to delete this comment");
        }

        const deletedComment = await this.commentRepository.findOneAndDelete({ filter: { _id: id } });
        if (deletedComment?.attachment) {
            await this.cloudService.deleteAsset({ Key: deletedComment.attachment })
        }
        return deletedComment
    }
}
export default new CommentService()