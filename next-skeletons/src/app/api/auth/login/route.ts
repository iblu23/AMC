/**
 * NEXT.JS PREP: Auth Login Route Handler
 * Replaces: server/controllers/authController.js (login)
 * 
 * MIGRATION NOTES:
 * - POST: Validate email/password against admin_users table
 * - bcrypt.compare for password verification
 * - Generate JWT token
 * - Consider setting httpOnly cookie instead of returning token in body
 * - Rate limit: 10 attempts per 15 minutes (port from server/routes/auth.js)
 * 
 * EXPRESS ORIGINAL:
 *   router.post('/login', loginLimiter, authController.login);
 */

import { NextRequest, NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import bcrypt from 'bcryptjs';
// import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  // TODO: Port from authController.login
  return NextResponse.json({ message: 'Auth login — skeleton' });
}
