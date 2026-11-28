"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const notificationSchema = new mongoose_1.default.Schema({
    senderId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User"
    },
    recipientId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    typeNotification: {
        type: String,
        enum: enum_1.NotificationTypeEnum
    },
    targetId: mongoose_1.default.Schema.Types.ObjectId,
    contentNotification: {
        type: String,
        required: true
    },
    isSeen: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    versionKey: "versionData",
    collection: "NOTIFICATION_DB"
});
exports.NotificationModel = mongoose_1.default.models.Notification || mongoose_1.default.model("Notification", notificationSchema);
