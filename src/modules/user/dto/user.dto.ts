import z from 'zod';
import { allUsersSchema, getFollowSchema, getNotificationSchema, seenNotificationSchema, userDataSchemaToUpdate } from '../user.validation';
export type AllUsersDto = z.infer<ReturnType<typeof allUsersSchema>> 
export type GetFollowersDto = z.infer<ReturnType<typeof getFollowSchema>> 
export type GetNotificationDto = z.infer<ReturnType<typeof getNotificationSchema>>["query"]
export type UpdateDto = z.infer<ReturnType<typeof userDataSchemaToUpdate>>
export type SeenNotificationDto = z.infer<ReturnType<typeof seenNotificationSchema>>
