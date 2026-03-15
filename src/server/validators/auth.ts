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
    role: z.enum(['superadmin', 'admin', 'staff']).optional(),
});

export const verifyEmailInputSchema = z.object({
    token: z.string().trim().min(20).max(512),
});

export const resendVerificationInputSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => isRfc5322Email(value), 'Invalid email format'),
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
export type VerifyEmailInput = z.infer<typeof verifyEmailInputSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

export const verifyTwoFactorInputSchema = z.object({
    code: z.string().trim().min(6).max(12),
});

export type VerifyTwoFactorInput = z.infer<typeof verifyTwoFactorInputSchema>;

export const twoFactorActionInputSchema = z.object({
    code: z.string().trim().min(6).max(12).optional(),
    backupCode: z.string().trim().min(5).max(32).optional(),
    privilegedMfaToken: z.string().trim().min(16).optional(),
});

export type TwoFactorActionInput = z.infer<typeof twoFactorActionInputSchema>;

export const beginWebauthnRegistrationInputSchema = z.object({
    nickname: z.string().trim().min(1).max(64).optional(),
});

export const finishWebauthnRegistrationInputSchema = z.object({
    challengeId: z.number().int().positive(),
    credential: z.unknown(),
});

export const beginWebauthnAuthenticationInputSchema = z.object({
    operation: z.string().trim().min(3).max(64),
});

export const finishWebauthnAuthenticationInputSchema = z.object({
    challengeId: z.number().int().positive(),
    credential: z.unknown(),
});

export const revokeWebauthnCredentialInputSchema = z.object({
    credentialId: z.number().int().positive(),
    replacementCode: z.string().trim().min(6).max(12).optional(),
    replacementBackupCode: z.string().trim().min(5).max(32).optional(),
    privilegedMfaToken: z.string().trim().min(16),
});

export type BeginWebauthnRegistrationInput = z.infer<typeof beginWebauthnRegistrationInputSchema>;
export type FinishWebauthnRegistrationInput = z.infer<typeof finishWebauthnRegistrationInputSchema>;
export type BeginWebauthnAuthenticationInput = z.infer<
    typeof beginWebauthnAuthenticationInputSchema
>;
export type FinishWebauthnAuthenticationInput = z.infer<
    typeof finishWebauthnAuthenticationInputSchema
>;
export type RevokeWebauthnCredentialInput = z.infer<typeof revokeWebauthnCredentialInputSchema>;

// ── Superadmin management schemas ──────────────────────────────────────────

export const updateAdminEmailInputSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => isRfc5322Email(value), 'Invalid email format'),
});

export const resetAdminPasswordInputSchema = z.object({
    newPassword: z.string().min(1),
});

export const updateAdminRoleInputSchema = z.object({
    role: z.enum(['superadmin', 'admin', 'staff']),
});

export const auditLogQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    eventType: z.string().trim().optional(),
    userId: z.coerce.number().int().positive().optional(),
    status: z.enum(['success', 'failure', 'warning']).optional(),
});

export type UpdateAdminEmailInput = z.infer<typeof updateAdminEmailInputSchema>;
export type ResetAdminPasswordInput = z.infer<typeof resetAdminPasswordInputSchema>;
export type UpdateAdminRoleInput = z.infer<typeof updateAdminRoleInputSchema>;
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
