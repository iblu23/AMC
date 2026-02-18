import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateToken, hashPassword, validatePassword, authenticateRequest } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest) {
    try {
        const { email, password, name, role = 'admin' } = await request.json();

        if (!email || !password || !name) {
            return errorResponse('Email, password, and name are required', 400);
        }

        const passwordError = validatePassword(password);
        if (passwordError) return errorResponse(passwordError, 400);

        const adminCount = await prisma.adminUser.count();

        if (adminCount > 0) {
            const user = authenticateRequest(request);
            if (!user || (user.role !== 'admin' && user.role !== 'superadmin')) {
                return errorResponse('Registration requires admin authentication', 403);
            }
        }

        const allowedRoles = ['admin', 'staff'];
        const safeRole = allowedRoles.includes(role) ? role : 'staff';

        const existingUser = await prisma.adminUser.findUnique({ where: { email } });
        if (existingUser) return errorResponse('Email already registered', 400);

        const passwordHash = await hashPassword(password);

        const newUser = await prisma.adminUser.create({
            data: { email, passwordHash, name, role: safeRole },
            select: { id: true, email: true, name: true, role: true },
        });

        const token = generateToken({ ...newUser, role: newUser.role ?? safeRole });

        return successResponse({ token, user: newUser }, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
