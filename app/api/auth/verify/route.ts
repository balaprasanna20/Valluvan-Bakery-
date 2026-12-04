import { NextRequest, NextResponse } from 'next/server';
import { hashSecret, makeSession, sessionCookieName, sessionCookieOptions, verifySecret } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow, updateStore } from '@/lib/store-data';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const userId = String(body?.userId ?? '');
  const code = String(body?.code ?? '').trim();
  const result = await updateStore(async state => {
    const user = state.users.find(entry => entry.id === userId);
    if (!user || !user.otpHash || !user.otpExpiresAt) return { error: 'Request a new verification code.' };
    if (new Date(user.otpExpiresAt).getTime() < Date.now()) return { error: 'That code expired. Request a new one.' };
    if ((user.otpAttempts ?? 0) >= 5) return { error: 'Too many attempts. Request a new code.' };
    user.otpAttempts = (user.otpAttempts ?? 0) + 1;
    if (!(await verifySecret(code, user.otpHash))) return { error: 'That verification code is incorrect.' };
    user.verified = true; user.otpHash = undefined; user.otpExpiresAt = undefined; user.otpAttempts = 0;
    await sendTransactionalEmail(state, user.email, 'Welcome to Valluvan Bakery & Cafe', `Welcome, ${user.name}! Your account is ready.`, 'welcome');
    return { userId: user.id, name: user.name, email: user.email };
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
  const response = NextResponse.json({ ok: true, user: result });
  response.cookies.set(sessionCookieName, makeSession(result.userId, 'user'), sessionCookieOptions);
  return response;
}
