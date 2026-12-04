import { NextRequest, NextResponse } from 'next/server';
import { randomInt } from 'node:crypto';
import { makeSession, sessionCookieName, sessionCookieOptions, verifySecret, hashSecret } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow, updateStore } from '@/lib/store-data';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  const code = String(randomInt(100000, 1_000_000));
  const result = await updateStore(async state => {
    const user = state.users.find(entry => entry.email === email);
    if (!user || !(await verifySecret(password, user.passwordHash))) return { error: 'Email or password is incorrect.', status: 401 as const };
    if (!user.verified) {
      if (user.otpExpiresAt && new Date(user.otpExpiresAt).getTime() > Date.now()) return { error: 'Verify your email before logging in.', status: 403 as const, userId: user.id };
      user.otpHash = await hashSecret(code); user.otpExpiresAt = new Date(Date.now() + 10 * 60_000).toISOString(); user.otpAttempts = 0;
      const delivered=await sendTransactionalEmail(state, user.email, 'Verify your Valluvan account', `Your one-time verification code is ${code}. It expires in 10 minutes.`, 'account_verification');
      return { error: 'A new verification code was sent to your email.', status: 403 as const, userId: user.id, devCode: code, delivered };
    }
    return { user: { id: user.id, name: user.name, email: user.email } };
  });
  if ('error' in result) return NextResponse.json({ error: result.error, userId: result.userId, ...(!result.delivered && process.env.NODE_ENV !== 'production' && result.devCode ? { devCode: result.devCode } : {}) }, { status: result.status });
  const response = NextResponse.json({ ok: true, user: result.user });
  response.cookies.set(sessionCookieName, makeSession(result.user.id, 'user'), sessionCookieOptions);
  return response;
}
