import z from 'zod';
import { logoutSchema } from '../auth.validation';
export type LogoutDto = z.infer<ReturnType<typeof logoutSchema>>["body"]