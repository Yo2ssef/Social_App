import z from 'zod';
import { getFollowSchema } from '../user.validation';
export type GetFollowersDto = z.infer<ReturnType<typeof getFollowSchema>> 