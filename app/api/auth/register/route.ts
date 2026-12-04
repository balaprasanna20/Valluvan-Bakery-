import { NextRequest, NextResponse } from 'next/server';
import { randomInt } from 'node:crypto';
import { hashSecret } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow, makeId, updateStore } from '@/lib/store-data';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const phone = String(body?.phone ?? '').replace(/[^\d+]/g, '');
  const password = String(body?.password ?? '');
  const birthday = String(body?.birthday ?? '').trim();
  const anniversary = String(body?.anniversary ?? '').trim();
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || phone.replace(/\D/g, '').length < 8 || password.length < 8) {
    return NextResponse.json({ error: 'Enter a valid name, email, phone number, and password with at least 8 characters.' }, { status: 400 });
  }
  const code = String(randomInt(100000, 1_000_000));
  const result = await updateStore(async state => {
    let user = state.users.find(entry => entry.email === email);
    if (user?.verified) return { error: 'An account already exists for this email. Please log in.' };
    const passwordHash = await hashSecret(password);
    if (!user) {
      user = { id: makeId('USR'), name, email, phone, passwordHash, verified: false, favorites: [], loyaltyPoints: 0, createdAt: atNow() };
      state.users.push(user);
    }
    user.name = name; user.phone = phone; user.passwordHash = passwordHash; user.birthday = birthday || undefined; user.anniversary = anniversary || undefined;
    user.otpHash = await hashSecret(code); user.otpExpiresAt = new Date(Date.now() + 10 * 60_000).toISOString(); user.otpAttempts = 0;
    const delivered=await sendTransactionalEmail(state, email, 'Verify your Valluvan account', `Your one-time verification code is ${code}. It expires in 10 minutes.`, 'account_verification');
    return { userId: user.id, delivered };
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json({ ok: true, userId: result.userId, message: 'Check your email for a verification code.', ...(!result.delivered && process.env.NODE_ENV !== 'production' ? { devCode: code } : {}) });
}
