import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { updateStore } from '@/lib/store-data';
export const runtime='nodejs';
export async function POST(request:NextRequest){if(getSession(request)?.role!=='admin')return NextResponse.json({error:'Admin login required.'},{status:401});const body=await request.json().catch(()=>null);const subject=String(body?.subject??'').trim();const message=String(body?.message??'').trim();const kind=String(body?.kind??'offer');if(!subject||!message)return NextResponse.json({error:'Enter a subject and message.'},{status:400});const count=await updateStore(async state=>{let total=0;for(const user of state.users){if(!user.verified)continue;await sendTransactionalEmail(state,user.email,subject,message,kind);total++}return total});return NextResponse.json({ok:true,recipients:count});}
