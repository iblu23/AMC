import { z } from 'zod';

export const loginInputSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
});

export const registerInputSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
    name: z.string().trim().min(1),
    role: z.enum(['admin', 'staff']).optional(),
});

export const changePasswordInputSchema = z
    .object({
        current_password: z.string().optional(),
        currentPassword: z.string().optional(),
        new_password: z.string().optional(),
        newPassword: z.string().optional(),
    })
    .transform((input) => ({
        currentPassword: input.current_password ?? input.currentPassword ?? '',
        newPassword: input.new_password ?? input.newPassword ?? '',
    }));

export type LoginInput = z.infer<typeof loginInputSchema>;
export type RegisterInput = z.infer<typeof registerInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
