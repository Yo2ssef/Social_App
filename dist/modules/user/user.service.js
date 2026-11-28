"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const enum_1 = require("../../common/enum");
const exception_1 = require("../../common/exception");
const service_1 = require("../../common/service");
const utils_1 = require("../../common/utils");
const database_1 = require("../../database");
class UserService {
    userRepository;
    followRepository;
    cloudService;
    notificationService;
    notificationRepository;
    constructor() {
        this.userRepository = database_1.userRepository;
        this.followRepository = database_1.followRepository;
        this.cloudService = service_1.cloudService;
        this.notificationRepository = database_1.notificationRepository;
        this.notificationService = service_1.notificationService;
    }
    selectsUserList() {
        return "_id firstName lastName image coverImage isPrivate";
    }
    selectsPublicProfile() {
        return "_id firstName lastName userName image coverImage gender isPrivate createdAt";
    }
    selectsAdminUserList() {
        return "_id firstName lastName email gender role provider phone dateOfBirth coverImage isPrivate createdAt updatedAt confirmEmail userName";
    }
    async getFollowersAndFollowingCount(userId) {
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
        ]);
        return { followers, following };
    }
    async checkFollowListAccess(id, user) {
        if (id === user._id.toString()) {
            return;
        }
        const account = await this.userRepository.findById({
            id: (0, utils_1.toObjectId)(id)
        });
        if (!account) {
            throw new exception_1.NotFoundException("User not found.");
        }
        if (account.isPrivate) {
            return { message: "This account is private. You can't access this list." };
        }
        return;
    }
    async uploadProfileImage(file, user) {
        const avatar = await this.cloudService.uploadAsset({
            file,
            path: `Users/${user._id.toString()}/Profile/Avatar`
        });
        const oldImageKey = user.image;
        user.image = avatar;
        await user.save();
        if (oldImageKey) {
            await this.cloudService.deleteAsset({ Key: oldImageKey });
        }
        return user;
    }
    async uploadCoverImage(files, user) {
        const coverImages = await this.cloudService.uploadAssets({
            files,
            path: `Users/${user._id.toString()}/Profile/CoverImage`
        });
        const oldCoverImagesKeys = user.coverImage;
        user.coverImage = coverImages;
        await user.save();
        if (oldCoverImagesKeys?.length) {
            await this.cloudService.deleteAssets({ Keys: oldCoverImagesKeys });
        }
        return user;
    }
    async profile(user) {
        const count = await this.getFollowersAndFollowingCount(user._id);
        user.password = undefined;
        return { user, ...count };
    }
    async update(data, { _id }) {
        const user = await this.userRepository.findByIdAndUpdate({
            id: _id,
            update: { ...data }
        });
        return user;
    }
    async allUsers({ userName, page = 1, limit = 5 }, user) {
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
            select: user.role === enum_1.RoleUserEnum.USER ?
                this.selectsUserList() :
                this.selectsAdminUserList(),
            page,
            limit
        });
        return users;
    }
    async getUser({ id }, user) {
        if (id === user._id.toString()) {
            return this.profile(user);
        }
        const account = await this.userRepository.findById({
            id: (0, utils_1.toObjectId)(id),
            select: this.selectsPublicProfile(),
        });
        if (!account) {
            throw new exception_1.NotFoundException("User not found.");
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
            };
        }
        const count = await this.getFollowersAndFollowingCount((0, utils_1.toObjectId)(id));
        return { account, ...count };
    }
    async follow({ id }, user) {
        if (id === user._id.toString()) {
            throw new exception_1.NotFoundException("You can't follow yourself.");
        }
        const account = await this.userRepository.findById({
            id: (0, utils_1.toObjectId)(id)
        });
        if (!account) {
            throw new exception_1.NotFoundException("User not found.");
        }
        const existingFollow = await this.followRepository.findOneAndDelete({
            filter: {
                follower: user._id,
                following: id
            }
        });
        if (existingFollow) {
            return { status: 200, followed: false, message: "Unfollowed successfully." };
        }
        await this.followRepository.createOne({
            data: { follower: user._id, following: account._id }
        });
        const tokens = await this.notificationService.getFCMsByUser({ userId: account._id });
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
                    typeNotification: enum_1.NotificationTypeEnum.FOLLOW,
                    targetId: user._id,
                    contentNotification: `${user.firstName} ${user.lastName} followed you.`
                }
            })
        ]);
        return { status: 201, followed: true, message: "Followed successfully." };
    }
    async getFollowers({ id }, { page, limit }, user) {
        const checkFollow = await this.checkFollowListAccess(id, user);
        if (checkFollow?.message) {
            return { message: checkFollow.message };
        }
        const result = await this.followRepository.paginate({
            filter: { following: (0, utils_1.toObjectId)(id) },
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
        });
        return {
            ...result,
            docs: (result.docs ?? []).map(({ follower, createdAt }) => ({
                ...follower,
                followAt: createdAt
            }))
        };
    }
    async getFollowings({ id }, { page, limit }, user) {
        const checkFollow = await this.checkFollowListAccess(id, user);
        if (checkFollow?.message) {
            return { message: checkFollow.message };
        }
        const result = await this.followRepository.paginate({
            filter: { follower: (0, utils_1.toObjectId)(id) },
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
        });
        return {
            ...result,
            docs: (result.docs ?? []).map(({ following, createdAt }) => ({
                ...following,
                followingAt: createdAt
            }))
        };
    }
    async suggestions({ limit }, user) {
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
        });
        return users;
    }
    async getNotifications({ page = 1, limit = 5, isSeen }, user) {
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
        ]);
        return { unSeenCount, ...result };
    }
    async readNotification({ id }, { action }, user) {
        let message;
        switch (action) {
            case enum_1.NotificationSeenEnum.ONE:
                if (!id)
                    throw new exception_1.NotFoundException("Notification ID is required for marking as read.");
                const notification = await this.notificationRepository.findOneAndUpdate({
                    filter: {
                        _id: (0, utils_1.toObjectId)(id),
                        recipientId: user._id,
                        isSeen: false
                    },
                    update: { isSeen: true },
                });
                if (!notification) {
                    throw new exception_1.NotFoundException("Notification not found or already read.");
                }
                message = "Notification marked as read successfully.";
                break;
            case enum_1.NotificationSeenEnum.ALL:
                await this.notificationRepository.updateMany({
                    filter: {
                        recipientId: user._id,
                        isSeen: false,
                    },
                    update: { isSeen: true }
                });
                message = "All notifications marked as read successfully.";
                break;
            default:
                throw new exception_1.NotFoundException("Invalid action. Please specify 'one' or 'all'.");
        }
        return { message };
    }
    async deleteNotification({ id }, user) {
        const deletedNotification = await this.notificationRepository.deleteOne({
            filter: {
                _id: (0, utils_1.toObjectId)(id),
                recipientId: user._id,
            }
        });
        if (!deletedNotification.deletedCount) {
            throw new exception_1.NotFoundException("Notification not found or already deleted.");
        }
        return deletedNotification;
    }
}
exports.UserService = UserService;
exports.default = new UserService();
