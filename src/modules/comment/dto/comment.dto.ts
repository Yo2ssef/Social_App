import { z } from 'zod';
import { createCommentSchema, getCommentsPostSchema, updateCommentSchema } from '../comment.validation';
export type CreateCommentDto = z.infer<ReturnType <typeof createCommentSchema>>
export type GetCommentsPostDto = z.infer<ReturnType <typeof getCommentsPostSchema>>
export type UpdateCommentDto = z.infer<ReturnType <typeof updateCommentSchema>>
