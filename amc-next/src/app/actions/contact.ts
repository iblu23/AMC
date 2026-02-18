'use server';

import { z } from 'zod';

const ContactSchema = z.object({
    name: z.string().min(2, 'Imię jest wymagane').max(100),
    email: z.string().email('Nieprawidłowy adres email'),
    phone: z.string().optional().default(''),
    message: z.string().min(10, 'Wiadomość musi mieć min. 10 znaków').max(2000),
});

interface ActionResult {
    success: boolean;
    error?: string;
}

export async function submitContact(
    _prev: ActionResult | null,
    formData: FormData
): Promise<ActionResult> {
    const raw = {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone') || '',
        message: formData.get('message'),
    };

    const parsed = ContactSchema.safeParse(raw);
    if (!parsed.success) {
        const firstError = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
        return { success: false, error: firstError || 'Nieprawidłowe dane formularza.' };
    }

    try {
        const apiUrl = process.env.INTERNAL_API_URL || '';
        if (apiUrl) {
            await fetch(`${apiUrl}/api/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(parsed.data),
            });
        }

        return { success: true };
    } catch {
        return { success: false, error: 'Wystąpił błąd. Spróbuj ponownie.' };
    }
}

export async function submitConsultation(
    _prev: ActionResult | null,
    formData: FormData
): Promise<ActionResult> {
    const raw = {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone') || '',
        message: formData.get('message') || '',
    };

    const parsed = ContactSchema.omit({ message: true })
        .extend({ message: z.string().max(2000).optional().default('') })
        .safeParse(raw);

    if (!parsed.success) {
        const firstError = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
        return { success: false, error: firstError || 'Nieprawidłowe dane formularza.' };
    }

    try {
        const apiUrl = process.env.INTERNAL_API_URL || '';
        if (apiUrl) {
            await fetch(`${apiUrl}/api/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...parsed.data, subject: 'Konsultacja' }),
            });
        }

        return { success: true };
    } catch {
        return { success: false, error: 'Wystąpił błąd. Spróbuj ponownie.' };
    }
}
