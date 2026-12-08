// Auth contracts: POST /auth/login, /auth/refresh, /auth/logout
import { z } from "zod";

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
});
export type User = z.infer<typeof UserSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/** Access token in the body; the refresh token arrives as an httpOnly cookie. */
export const AccessTokenSchema = z.object({
  accessToken: z.string().min(1),
  expiresAt: z.number().int(), // epoch milliseconds
});
export type AccessToken = z.infer<typeof AccessTokenSchema>;

export const LoginResponseSchema = AccessTokenSchema.extend({
  user: UserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
