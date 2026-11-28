import { z } from 'zod';
import { confirmEmailSchema, loginSchema, logoutSchema, resetPasswordSchema, signupSchema } from '../auth.validation';
export type SignupDto = z.infer<ReturnType<typeof signupSchema>>["body"]
export type ConfirmEmailDto = z.infer<ReturnType<typeof confirmEmailSchema>>["body"]
export type LogoutDto = z.infer<ReturnType<typeof logoutSchema>>["body"]
export type LoginDto = z.infer<ReturnType<typeof loginSchema>>
export type ResetPasswordDto =  z.infer<ReturnType<typeof resetPasswordSchema>>["body"]
