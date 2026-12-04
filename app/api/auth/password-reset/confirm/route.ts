import { createHash } from 'node:crypto';
import { NextRequest,NextResponse } from 'next/server';
import { hashSecret } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { updateStore } from '@/lib/store-data';
export const runtime='nodejs';
export async function POST(request:NextRequest){
  const body=await request.json().catch(()=>null);const token=String(body?.token??'');const password=String(body?.password??'');if(password.length<8)return NextResponse.json({error:'Password must be at least 8 characters.'},{status:400});
  const tokenHash=createHash('sha256').update(token).digest('hex');
  const result=await updateStore(async state=>{const user=state.users.find(entry=>{const pending=entry as typeof entry & {resetTokenHash?:string;resetExpiresAt?:string};return pending.resetTokenHash===tokenHash&&!!pending.resetExpiresAt&&new Date(pending.resetExpiresAt).getTime()>Date.now()});if(!user)return false;user.passwordHash=await hashSecret(password);delete (user as typeof user & {resetTokenHash?:string;resetExpiresAt?:string}).resetTokenHash;delete (user as typeof user & {resetTokenHash?:string;resetExpiresAt?:string}).resetExpiresAt;await sendTransactionalEmail(state,user.email,'Your Valluvan password was changed','Your account password was just changed. If you did not make this change, contact support immediately.','security_alert');return true});
  return result?NextResponse.json({ok:true}):NextResponse.json({error:'This reset link has expired or is invalid.'},{status:400});
}
