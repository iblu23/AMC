import { NextRequest } from 'next/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest) {
    try {
        const { name, email, phone, message } = await request.json();

        if (!name || !email || !message) {
            return errorResponse('Name, email, and message are required', 400);
        }

        // TODO: Send email via nodemailer when SMTP is configured
        console.log('Contact form submission:', { name, email, phone, message });

        return successResponse({ message: 'Message sent successfully' });
    } catch (error) {
        return handleApiError(error);
    }
}
