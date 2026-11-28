import { BadRequestException, NotFoundException } from '../../common/exception';
import { IPaginate } from '../../common/interface';
import { cloudService, CloudService, notificationService, NotificationService } from '../../common/service';
import { FileType, ObjectIdType } from '../../common/types';
import { CommentRepository, commentRepository, HPost, HUser, notificationRepository, NotificationRepository, postRepository, PostRepository, UserRepository, userRepository, } from '../../database';
import { CreatePostDto, GetPostsUserDto, UpdatePostDto, ReactionDto } from './dto/post.dto';
import { generateObjectId, toObjectId } from '../../common/utils';
import { NotificationTypeEnum } from '../../common/enum';
class PostService {
    private readonly postRepository: PostRepository;
    private readonly commentRepository: CommentRepository;
    private readonly userRepository: UserRepository;
    private readonly cloudService: CloudService;
    private readonly notificationService: NotificationService;
    private readonly notificationRepository: NotificationRepository;
    constructor() {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
        this.cloudService = cloudService;
        this.notificationRepository = notificationRepository
        this.notificationService = notificationService;
    }
    private selectsUser(): string {
        return "_id firstName lastName image coverImage isPrivate"
    }
    private async checkMentions(mentions: string[]) {
        if (!mentions.length) return;
        const mentionedUsers = await this.userRepository.find({
            filter: { _id: { $in: mentions } }
        })
        if (mentionedUsers?.length !== mentions.length) {
            throw new NotFoundException("One or more mentioned users do not exist.");
        }
    }
    private checkRemoveMentions(
        currentMentions: ObjectIdType[],
        removeMentions: string[]
    ) {
        if (!removeMentions.length) return
        const currentMentionsSet = new Set(currentMentions.map(id => id.toString()))
        const invalidMentions = removeMentions.filter(id => !currentMentionsSet.has(id))

        if (invalidMentions.length) {
            throw new BadRequestException("One or more users are not mentioned in this post.")
        }
    }

    async createPost(
        user: HUser,
        { content, allowShare, mentions, privacy, allowComments }: CreatePostDto["body"],
        files: CreatePostDto["files"]
    ) {
        await this.checkMentions(mentions ?? [])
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
                allowComments,
                mentions,
                privacy,
                attachments
            }
        });
        if (!post) {
            throw new BadRequestException("Failed to create post.");
        }
        if (mentions?.length) {
            const contentNotification = `${user.firstName} ${user.lastName} mentioned you in a post.`;
            await this.notificationRepository.create({
                data: mentions.map(mention => ({
                    senderId: user._id,
                    recipientId: toObjectId(mention),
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
        })
        return posts
    }

    async getPost({ id }: { id: ObjectIdType }): Promise<HPost> {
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
        })
        if (!post) {
            throw new BadRequestException("Post not found.");
        }
        return post
    }

    async updatePost(
        user: HUser,
        {
            content,
            allowShare,
            privacy,
            allowComments,
            mentions,
            removeAttachments,
            removeMentions
        }: UpdatePostDto["body"],
        { id }: UpdatePostDto["params"],
        files: UpdatePostDto["files"]
    ) {
        const post = await this.postRepository.findOne({
            filter: { _id: id, createdBy: user._id }
        })
        if (!post) {
            throw new NotFoundException("Post not found or you are not authorized to update this post.");
        }

        this.checkRemoveMentions(post.mentions ?? [], removeMentions ?? [])

        const currentMentionsCount = post.mentions?.length ?? 0

        const finalMentionsCount =
            currentMentionsCount
            - (removeMentions?.length ?? 0)
            + (mentions?.filter(id => !post.mentions?.some(currentId => currentId.toString() === id)).length ?? 0)

        if (finalMentionsCount > 5) {
            throw new BadRequestException("Maximum 5 mentions allowed.")
        }

        await this.checkMentions(mentions ?? [])

        removeAttachments = removeAttachments?.filter(ele => post.attachments?.includes(ele))
        const attachmentsCount =
            (post.attachments?.length ?? 0)
            - (removeAttachments?.length ?? 0)
            + (files?.length ?? 0)

        if (attachmentsCount > 3) {
            throw new BadRequestException("Total attachments cannot exceed 3.");
        }

        const postContent = content ?? post.content
        if (!postContent?.length && !attachmentsCount) {
            throw new BadRequestException("Post must have content or attachments.")
        }

        const attachments = files?.length ?
            await this.cloudService.uploadAssets({
                files: files as FileType[],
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
                                        removeMentions?.map(id => toObjectId(id)) ?? []
                                    ]
                                },
                                mentions?.map(id => toObjectId(id)) ?? []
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
            throw new NotFoundException("Post update failed.");
        }
        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments as string[] });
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
        }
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
                : []
            ),
            this.cloudService.deleteFilesDir({ prefix: `Comments/${deletedPost._id.toString()}` }),
            this.commentRepository.deleteMany({ filter: { postId: deletedPost._id } }),
            this.notificationRepository.deleteMany({ filter: { targetId: deletedPost._id } })
        ]);

        return deletedPost
    }

    async toggleReaction(
        user: HUser,
        { id }: ReactionDto["params"],
        { reaction }: ReactionDto["body"]
    ) {
        const post = await this.postRepository.findOne({
            filter: {
                _id: toObjectId(id)
            },
            projection: { reactions: { $elemMatch: { createdBy: user._id } } }
        });
        if (!post) {
            throw new NotFoundException("Post not found.");
        }
        const existingReaction = post?.reactions?.[0]?.reaction;
        let update;
        let message: string;
        let status: number;
        if (!existingReaction) {
            update = {
                $push: {
                    reactions: { createdBy: user._id, reaction }
                }
            };
            message = "Reaction added successfully.";
            status = 201;
        } else if (existingReaction === reaction) {
            update = {
                $pull: {
                    reactions: { createdBy: user._id }
                }
            };
            message = "Reaction removed successfully.";
            status = 200;
        } else {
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
                _id: toObjectId(id),
                ...(existingReaction ? { "reactions.createdBy": user._id } : {})
            },
            update
        });
        return { result, message, status };
    }
}
export default new PostService()