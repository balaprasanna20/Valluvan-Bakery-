import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readStore } from '@/lib/store-data';
export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) return NextResponse.json({ user: null });
  if (session.role === 'admin') return NextResponse.json({ user: { id: 'admin', name: 'Valluvan Admin', role: 'admin' } });
  const state = await readStore(); const user = state.users.find(entry => entry.id === session.id && entry.verified);
  return NextResponse.json({ user: user ? { id: user.id, name: user.name, email: user.email, phone: user.phone, birthday: user.birthday, anniversary: user.anniversary, loyaltyPoints: user.loyaltyPoints } : null });
}
