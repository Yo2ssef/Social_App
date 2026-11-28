export enum NotificationTypeEnum {
    MENTION_POST = "Mention_Post",
    LIKE_POST = "Like_Post",
    LIKE_COMMENT = "Like_Comment",
    COMMENT_POST = "Comment_Post",
    REACTION_POST = "Reaction_Post",
    REPLY_COMMENT = "Reply_Comment",
    FOLLOW = "Follow",
    FRIEND_REQUEST = "Friend_Request",
    FRIEND_ACCEPT = "Friend_Accept",
    SYSTEM_LOGIN = "System_Login",
    ADMIN_MESSAGE = "Admin_Message",
}
export enum NotificationSeenEnum {
    ONE,
    ALL
}