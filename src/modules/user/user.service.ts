import { NotificationSeenEnum, NotificationTypeEnum, RoleUserEnum } from '../../common/enum';
import { NotFoundException } from '../../common/exception';
import { cloudService, CloudService, notificationService, NotificationService } from '../../common/service';
import { FileType, ObjectIdType } from '../../common/types';
import { toObjectId } from '../../common/utils';
import { HUser, followRepository, FollowRepository, userRepository, UserRepository, NotificationRepository, notificationRepository, } from '../../database';
import { AllUsersDto, GetFollowersDto, UpdateDto, GetNotificationDto, SeenNotificationDto } from './dto/user.dto';
import { IFollowResponse } from './entities/user.entities';
export class UserService {
    private readonly userRepository: UserRepository;
    private readonly followRepository: FollowRepository;
    private readonly cloudService: CloudService;
    private readonly notificationService: NotificationService;
    private readonly notificationRepository: NotificationRepository;
    constructor() {
        this.userRepository = userRepository;
        this.followRepository = followRepository;
        this.cloudService = cloudService;
        this.notificationRepository = notificationRepository
        this.notificationService = notificationService;
    }
    private selectsUserList(): string {
        return "_id firstName lastName image coverImage isPrivate"
    }
    private selectsPublicProfile(): string {
        return "_id firstName lastName userName image coverImage gender isPrivate createdAt"
    }
    private selectsAdminUserList(): string {
        return "_id firstName lastName email gender role provider phone dateOfBirth coverImage isPrivate createdAt updatedAt confirmEmail userName"
    }
    private async getFollowersAndFollowingCount(userId: ObjectIdType) {
        const [followers, following] = await Promise.all([
            this.followRepository.countDocuments({
                filter: {
                    following: userId
                }
            }),
            this.followRepository.countDocuments({
                filter: {
                    follower: userId
                }
            })
        ])
        return { followers, following }
    }
    private async checkFollowListAccess(id: string, user: HUser) {
        if (id === user._id.toString()) {
            return;
        }
        const account = await this.userRepository.findById({
            id: toObjectId(id)
        });
        if (!account) {
            throw new NotFoundException("User not found.");
        }
        if (account.isPrivate) {
            return { message: "This account is private. You can't access this list." }
        }
        return;
    }

    async uploadProfileImage(file: FileType, user: HUser) {
        const avatar = await this.cloudService.uploadAsset({
            file,
            path: `Users/${user._id.toString()}/Profile/Avatar`
        })
        const oldImageKey = user.image;
        user.image = avatar
        await user.save()
        if (oldImageKey) {
            await this.cloudService.deleteAsset({ Key: oldImageKey })
        }
        return user
    }

    async uploadCoverImage(files: FileType[], user: HUser) {
        const coverImages = await this.cloudService.uploadAssets({
            files,
            path: `Users/${user._id.toString()}/Profile/CoverImage`
        })
        const oldCoverImagesKeys = user.coverImage;
        user.coverImage = coverImages
        await user.save()
        if (oldCoverImagesKeys?.length) {
            await this.cloudService.deleteAssets({ Keys: oldCoverImagesKeys })
        }
        return user
    }

    async profile(user: HUser) {
        const count = await this.getFollowersAndFollowingCount(user._id)
        user.password = undefined
        return { user, ...count }
    }

    async update(data: UpdateDto["body"], { _id }: HUser): Promise<HUser> {
        const user = await this.userRepository.findByIdAndUpdate({
            id: _id,
            update: { ...data }
        })
        return user as HUser
    }

    async allUsers({ userName, page = 1, limit = 5 }: AllUsersDto["query"], user: HUser) {
        const users = await this.userRepository.paginate({
            filter: userName ? {
                $expr: {
                    $regexMatch: {
                        input: {
                            $concat: [
                                { $ifNull: ["$firstName", ""] }, " ", { $ifNull: ["$lastName", ""] }
                            ]
                        },
                        regex: userName, options: "i"
                    }
                }
            } : {},
            select: user.role === RoleUserEnum.USER ?
                this.selectsUserList() :
                this.selectsAdminUserList(),
            page,
            limit
        })
        return users
    }

    async getUser({ id }: { id: string }, user: HUser) {
        if (id === user._id.toString()) {
            return this.profile(user)
        }
        const account = await this.userRepository.findById({
            id: toObjectId(id),
            select: this.selectsPublicProfile(),
        })
        if (!account) {
            throw new NotFoundException("User not found.");
        }
        if (account?.isPrivate) {
            return {
                account: {
                    _id: account._id,
                    firstName: account.firstName,
                    lastName: account.lastName,
                    image: account.image,
                    coverImage: account.coverImage,
                    isPrivate: account.isPrivate,
                    message: "This account is private. You can't access the full profile."
                }
            }
        }
        const count = await this.getFollowersAndFollowingCount(toObjectId(id))
        return { account, ...count }
    }

    async follow({ id }: { id: string }, user: HUser): Promise<IFollowResponse> {
        if (id === user._id.toString()) {
            throw new NotFoundException("You can't follow yourself.")
        }
        const account = await this.userRepository.findById({
            id: toObjectId(id)
        })
        if (!account) {
            throw new NotFoundException("User not found.")
        }
        const existingFollow = await this.followRepository.findOneAndDelete({
            filter: {
                follower: user._id,
                following: id
            }
        })
        if (existingFollow) {
            return { status: 200, followed: false, message: "Unfollowed successfully." }
        }
        await this.followRepository.createOne({
            data: { follower: user._id, following: account._id }
        })
        const tokens = await this.notificationService.getFCMsByUser({ userId: account._id })
        await Promise.all([
            this.notificationService.sendNotifications({
                tokens,
                notification: {
                    title: `${user.firstName} ${user.lastName} followed you.`,
                    body: "Check out their profile and see what they're up to!",
                }
            }),
            this.notificationRepository.createOne({
                data: {
                    senderId: user._id,
                    recipientId: account._id,
                    typeNotification: NotificationTypeEnum.FOLLOW,
                    targetId: user._id,
                    contentNotification: `${user.firstName} ${user.lastName} followed you.`
                }
            })
        ])

        return { status: 201, followed: true, message: "Followed successfully." }
    }

    async getFollowers(
        { id }: GetFollowersDto["params"],
        { page, limit }: GetFollowersDto["query"],
        user: HUser
    ) {
        const checkFollow = await this.checkFollowListAccess(id, user);
        if (checkFollow?.message) {
            return { message: checkFollow.message }
        }
        const result = await this.followRepository.paginate({
            filter: { following: toObjectId(id) },
            select: "follower createdAt -_id",
            options: {
                populate: {
                    path: "follower",
                    select: this.selectsUserList()
                },
                lean: true,
                sort: { createdAt: -1, _id: -1 }
            },
            page,
            limit
        })
        return {
            ...result,
            docs: (result.docs ?? []).map(({ follower, createdAt }) => ({
                ...follower,
                followAt: createdAt
            }))
        }
    }

    async getFollowings(
        { id }: GetFollowersDto["params"],
        { page, limit }: GetFollowersDto["query"],
        user: HUser
    ) {
        const checkFollow = await this.checkFollowListAccess(id, user);
        if (checkFollow?.message) {
            return { message: checkFollow.message }
        }
        const result = await this.followRepository.paginate({
            filter: { follower: toObjectId(id) },
            select: "following createdAt -_id",
            options: {
                populate: {
                    path: "following",
                    select: this.selectsUserList()
                },
                lean: true,
                sort: { createdAt: -1, _id: -1 }
            },
            page,
            limit
        })
        return {
            ...result,
            docs: (result.docs ?? []).map(({ following, createdAt }) => ({
                ...following,
                followingAt: createdAt
            }))
        };
    }

    async suggestions({ limit }: { limit: number }, user: HUser) {
        const users = await this.userRepository.aggregate({
            pipeline: [{
                $match: { _id: { $ne: user._id } }
            },
            { $sample: { size: limit } },
            {
                $project: {
                    _id: 1,
                    firstName: 1,
                    lastName: 1,
                    userName: 1,
                    image: 1,
                    coverImage: 1,
                    isPrivate: 1
                }
            }],
            options: ({})
        })
        return users
    }

    async getNotifications({ page = 1, limit = 5, isSeen }: GetNotificationDto, user: HUser) {
        const [result, unSeenCount] = await Promise.all([
            this.notificationRepository.paginate({
                filter: {
                    recipientId: user._id,
                    isSeen: isSeen ? isSeen : { $in: [true, false] }
                },
                select: "-versionData",
                page,
                limit,
                options: {
                    sort: { createdAt: -1 }
                }
            }),
            this.notificationRepository.countDocuments({
                filter: {
                    recipientId: user._id,
                    isSeen: false
                }
            })
        ])

        return { unSeenCount, ...result }
    }

    async readNotification(
        { id }: SeenNotificationDto["params"],
        { action }: SeenNotificationDto["body"],
        user: HUser
    ) {
        let message;
        switch (action) {
            case NotificationSeenEnum.ONE:
                if (!id) throw new NotFoundException("Notification ID is required for marking as read.")
                const notification = await this.notificationRepository.findOneAndUpdate({
                    filter: {
                        _id: toObjectId(id),
                        recipientId: user._id,
                        isSeen: false
                    },
                    update: { isSeen: true },
                })
                if (!notification) {
                    throw new NotFoundException("Notification not found or already read.")
                }
                message = "Notification marked as read successfully."
                break;
            case NotificationSeenEnum.ALL:
                await this.notificationRepository.updateMany({
                    filter: {
                        recipientId: user._id,
                        isSeen: false,
                    },
                    update: { isSeen: true }
                })
                message = "All notifications marked as read successfully."
                break;
            default:
                throw new NotFoundException("Invalid action. Please specify 'one' or 'all'.")
        }
        return { message }
    }

    async deleteNotification({ id }: { id: string }, user: HUser) {
        const deletedNotification = await this.notificationRepository.deleteOne({
            filter: {
                _id: toObjectId(id),
                recipientId: user._id,
            }
        })
        if (!deletedNotification.deletedCount) {
            throw new NotFoundException("Notification not found or already deleted.")
        }
        return deletedNotification
    }
}
export default new UserService()