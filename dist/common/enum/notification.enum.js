"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationSeenEnum = exports.NotificationTypeEnum = void 0;
var NotificationTypeEnum;
(function (NotificationTypeEnum) {
    NotificationTypeEnum["MENTION_POST"] = "Mention_Post";
    NotificationTypeEnum["LIKE_POST"] = "Like_Post";
    NotificationTypeEnum["LIKE_COMMENT"] = "Like_Comment";
    NotificationTypeEnum["COMMENT_POST"] = "Comment_Post";
    NotificationTypeEnum["REACTION_POST"] = "Reaction_Post";
    NotificationTypeEnum["REPLY_COMMENT"] = "Reply_Comment";
    NotificationTypeEnum["FOLLOW"] = "Follow";
    NotificationTypeEnum["FRIEND_REQUEST"] = "Friend_Request";
    NotificationTypeEnum["FRIEND_ACCEPT"] = "Friend_Accept";
    NotificationTypeEnum["SYSTEM_LOGIN"] = "System_Login";
    NotificationTypeEnum["ADMIN_MESSAGE"] = "Admin_Message";
})(NotificationTypeEnum || (exports.NotificationTypeEnum = NotificationTypeEnum = {}));
var NotificationSeenEnum;
(function (NotificationSeenEnum) {
    NotificationSeenEnum[NotificationSeenEnum["ONE"] = 0] = "ONE";
    NotificationSeenEnum[NotificationSeenEnum["ALL"] = 1] = "ALL";
})(NotificationSeenEnum || (exports.NotificationSeenEnum = NotificationSeenEnum = {}));
