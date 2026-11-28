import { z } from 'zod';
import { createPostSchema, getPostsUserSchema, reactionSchema, updatePostSchema } from '../post.validation';
export type CreatePostDto = z.infer<ReturnType <typeof createPostSchema>>
export type GetPostsUserDto = z.infer<ReturnType <typeof getPostsUserSchema>>
export type ReactionDto = z.infer<ReturnType <typeof reactionSchema>>
export type UpdatePostDto = z.infer<ReturnType <typeof updatePostSchema>>