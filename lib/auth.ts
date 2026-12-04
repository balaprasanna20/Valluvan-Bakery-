import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { NextRequest } from 'next/server';

const scrypt = promisify(scryptCallback);
const cookieName = 'valluvan_session';
const sessionDays = 14;
type Session = { id: string; role: 'user' | 'admin'; exp: number };

function secret() {
  const configured = process.env.AUTH_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET must be configured in production.');
  return 'local-development-secret-change-before-deploy';
}

export async function hashSecret(value: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(value, salt, 64) as Buffer;
  return `${salt}:${key.toString('hex')}`;
}

export async function verifySecret(value: string, encoded: string) {
  const [salt, expectedHex] = encoded.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await scrypt(value, salt, expected.length) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function makeSession(id: string, role: Session['role']) {
  const payload = Buffer.from(JSON.stringify({ id, role, exp: Date.now() + sessionDays * 86400000 } satisfies Session)).toString('base64url');
  const signature = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function getSession(request: NextRequest): Session | null {
  try {
    const token = request.cookies.get(cookieName)?.value;
    if (!token) return null;
    const [payload, signature] = token.split('.');
    const expected = createHmac('sha256', secret()).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session;
    return value.exp > Date.now() ? value : null;
  } catch { return null; }
}

export const sessionCookieName = cookieName;
export const sessionCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: sessionDays * 86400 };
