import { BadRequestException, NotFoundException } from '../../common/exception';
import { IPaginate } from '../../common/interface';
import { cloudService, CloudService, notificationService, NotificationService } from '../../common/service';
import { FileType, ObjectIdType } from '../../common/types';
import { HPost, HUser, notificationRepository, NotificationRepository, postRepository, PostRepository, UserRepository, userRepository, } from '../../database';
import { CreatePostDto, GetPostsUserDto, UpdatePostDto, ReactionDto } from './dto';
import { generateObjectId, toObjectID } from '../../common/utils';
import { NotificationTypeEnum } from '../../common/enum';
class PostService {
    private readonly postRepository: PostRepository;
    private readonly userRepository: UserRepository;
    private readonly cloudService: CloudService;
    private readonly notificationService: NotificationService;
    private readonly notificationRepository: NotificationRepository;
    constructor() {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.cloudService = cloudService;
        this.notificationRepository = notificationRepository
        this.notificationService = notificationService;
    }
    private selectsUser(): string {
        return "_id firstName lastName image coverImage isPrivate"
    }

    async createPost(
        user: HUser,
        { content, allowShare, mentions, privacy }: CreatePostDto["body"],
        { files }: CreatePostDto
    ) {
        if (mentions?.length) {
            const mentionedUsers = await this.userRepository.find({
                filter: { _id: { $in: mentions } }
            })
            if (mentionedUsers?.length !== mentions.length) {
                throw new NotFoundException("One or more mentioned users do not exist.");
            }
        }
        const postId = generateObjectId();
        const attachments = files?.length
            ? await this.cloudService.uploadAssets({
                files: files as FileType[],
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
                    recipientId: toObjectID(mention),
                    typeNotification: NotificationTypeEnum.MENTION_POST,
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
                })
            }
        }
        return post
    }

    async getPosts(user: HUser, { page, limit }: GetPostsUserDto["query"]): Promise<IPaginate<HPost>> {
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
        })
        return posts
    }

    async getPost({ id }: { id: ObjectIdType }): Promise<HPost> {
        const post = await this.postRepository.findById({
            id,
            options: {
                populate: {
                    path: "createdBy",
                    select: this.selectsUser()
                }
            }
        })
        if (!post) {
            throw new BadRequestException("Post not found.");
        }
        return post
    }

    async updatePost(
        user: HUser,
        { content, allowShare, privacy }: UpdatePostDto["body"],
        { id }: UpdatePostDto["params"],
        files: UpdatePostDto["files"]
    ) {
        const post = await this.postRepository.findOne({
            filter: { _id: id, createdBy: user._id.toString() }
        });
        if (!post) {
            throw new BadRequestException("Post not found or you are not authorized to update this post.");
        }
        const attachments = files ?
            await this.cloudService.uploadAssets({
                files: files as FileType[],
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
            await this.cloudService.deleteAssets({ Keys: post.attachments as string[] });
        }
        return updatedPost
    }

    async deletePost(user: HUser, { id }: { id: ObjectIdType }): Promise<HPost> {
        const deletedPost = await this.postRepository.findOneAndDelete({
            filter: {
                _id: id,
                createdBy: user._id
            }
        })
        if (!deletedPost) {
            throw new BadRequestException("Post not found or you are not authorized to delete this post.");
        }
        await Promise.all([
            ...(deletedPost.attachments?.length ?
                [this.cloudService.deleteAssets({ Keys: deletedPost.attachments })]
                : []),
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedPost._id.toString()}` })
        ]);

        return deletedPost
    }

    async addReaction(
        user: HUser,
        { id }: ReactionDto["params"],
        { reaction }: ReactionDto["body"]
    ) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: toObjectID(id),
                "reactions.createdBy": { $ne: user._id }
            },
            update: {
                $push: {
                    reactions: { createdBy: user._id, reaction }
                }
            }
        })

        if (!post) {
            throw new BadRequestException("Post not found or reaction already exists.");
        }
        await Promise.all([
            this.notificationRepository.createOne({
                data: {
                    senderId: user._id,
                    recipientId: post.createdBy,
                    typeNotification: NotificationTypeEnum.REACTION_POST,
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
        ])
        return post
    }

    async updateReaction(
        user: HUser,
        { id }: ReactionDto["params"],
        { reaction }: ReactionDto["body"]
    ) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: toObjectID(id),
                "reactions.createdBy": user._id
            },
            update: {
                $set: {
                    "reactions.$.reaction": reaction
                }
            }
        });

        if (!post) {
            throw new BadRequestException("Post not found or reaction does not exist.");
        }

        return post;
    }

    async deleteReaction(
        user: HUser,
        { id }: ReactionDto["params"]
    ) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: toObjectID(id),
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
            throw new BadRequestException("Post not found or reaction does not exist.");
        }

        return post;
    }
}
export default new PostService()