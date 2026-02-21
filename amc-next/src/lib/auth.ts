import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'amc-dev-secret-change-in-production';

export interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getAuthFromRequest(request: Request): Promise<JwtPayload | null> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return verifyToken(authHeader.slice(7));
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (token) {
    return verifyToken(token);
  }

  return null;
}

export async function requireAuth(request: Request): Promise<JwtPayload> {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    throw new Error('Unauthorized');
  }
  return auth;
}

export async function requireAdmin(request: Request): Promise<JwtPayload> {
  const auth = await requireAuth(request);
  if (auth.role !== 'admin' && auth.role !== 'superadmin') {
    throw new Error('Forbidden');
  }
  return auth;
}
