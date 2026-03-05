import { z } from 'zod';
import { isRfc5322Email } from '@/server/security/emailValidation';

export const loginInputSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => isRfc5322Email(value), 'Invalid email format'),
    password: z.string().min(1),
    totpCode: z.string().trim().optional(),
    backupCode: z.string().trim().optional(),
    deviceFingerprint: z.string().trim().optional(),
});

export const registerInputSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => isRfc5322Email(value), 'Invalid email format'),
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

export const verifyTwoFactorInputSchema = z.object({
    code: z.string().trim().min(6).max(12),
});

export type VerifyTwoFactorInput = z.infer<typeof verifyTwoFactorInputSchema>;

export const twoFactorActionInputSchema = z.object({
    code: z.string().trim().min(6).max(12).optional(),
    backupCode: z.string().trim().min(5).max(32).optional(),
});

export type TwoFactorActionInput = z.infer<typeof twoFactorActionInputSchema>;
