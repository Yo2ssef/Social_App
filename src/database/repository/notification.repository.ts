import { DatabaseRepository } from "./base.repository";
import { INotification } from "../../common/interface";
import { NotificationModel } from '../model';
export class NotificationRepository extends DatabaseRepository<INotification> {
    constructor() { super(NotificationModel) }
}
export const notificationRepository = new NotificationRepository()