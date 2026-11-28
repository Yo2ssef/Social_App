import mongoose, { HydratedDocument } from 'mongoose';
import { INotification } from '../../common/interface';
import { NotificationTypeEnum } from '../../common/enum';

const notificationSchema = new mongoose.Schema<INotification>(
    {
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        recipientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        typeNotification: {
            type: String,
            enum: NotificationTypeEnum
        },
        targetId: mongoose.Schema.Types.ObjectId,
        contentNotification: {
            type: String,
            required: true
        },
        isSeen: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        id: false,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
        optimisticConcurrency: true,
        versionKey: "versionData",
        collection: "NOTIFICATION_DB"
    }
)

export const NotificationModel = mongoose.models.Notification || mongoose.model<INotification>("Notification", notificationSchema)
export type HNotification = HydratedDocument<INotification>