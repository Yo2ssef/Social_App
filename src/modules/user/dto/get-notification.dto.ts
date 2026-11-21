import z from 'zod';
import { getNotificationSchema } from '../user.validation';
export type GetNotificationDto = z.infer<ReturnType<typeof getNotificationSchema>>["query"]