import { NotificationTypeEnum } from '../enum';
import { ObjectIdType } from '../types';
export interface INotification {
    senderId?: ObjectIdType;
    recipientId: ObjectIdType;
    typeNotification: NotificationTypeEnum;
    targetId?: ObjectIdType;
    contentNotification?: string;
    isRead: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}