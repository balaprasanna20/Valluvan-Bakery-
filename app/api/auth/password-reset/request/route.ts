import { NextRequest,NextResponse } from 'next/server';
import { randomBytes,createHash } from 'node:crypto';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow,updateStore } from '@/lib/store-data';
export const runtime='nodejs';
export async function POST(request:NextRequest){
  const body=await request.json().catch(()=>null);const email=String(body?.email??'').trim().toLowerCase();const token=randomBytes(32).toString('base64url');
  const result=await updateStore(async state=>{const user=state.users.find(entry=>entry.email===email&&entry.verified);if(!user)return false;(user as typeof user & {resetTokenHash?:string;resetExpiresAt?:string}).resetTokenHash=createHash('sha256').update(token).digest('hex');(user as typeof user & {resetTokenHash?:string;resetExpiresAt?:string}).resetExpiresAt=new Date(Date.now()+30*60_000).toISOString();const delivered=await sendTransactionalEmail(state,email,'Reset your Valluvan password',`Use this link within 30 minutes to reset your password: ${new URL(`/reset-password?token=${encodeURIComponent(token)}`,request.url).toString()}`,'password_reset');return {delivered}});
  return NextResponse.json({ok:true,message:'If an account exists for that email, a reset link has been sent.',...(!process.env.NODE_ENV||process.env.NODE_ENV!=='production')&&result&&!result.delivered?{devToken:token}:{}});
}
