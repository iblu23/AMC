import { z } from 'zod';

export const loginSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
    totpCode: z.string().trim().optional(),
    backupCode: z.string().trim().optional(),
});

export type LoginPayload = z.infer<typeof loginSchema>;
