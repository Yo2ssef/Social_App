import { z } from 'zod';
import { reactionSchema } from '../post.validation';
export type ReactionDto = z.infer<ReturnType <typeof reactionSchema>>