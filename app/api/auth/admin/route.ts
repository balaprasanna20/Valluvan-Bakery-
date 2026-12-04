import { NextRequest, NextResponse } from 'next/server';
import { makeSession, sessionCookieName, sessionCookieOptions } from '@/lib/auth';
export async function POST(request:NextRequest){
  const body=await request.json().catch(()=>null);
  const expectedEmail=(process.env.ADMIN_EMAIL|| (process.env.NODE_ENV==='production'?'':'admin@valluvan.local')).toLowerCase();
  const expectedPassword=process.env.ADMIN_PASSWORD|| (process.env.NODE_ENV==='production'?'':'ValluvanAdmin123!');
  if(!expectedEmail||!expectedPassword)return NextResponse.json({error:'Configure ADMIN_EMAIL and ADMIN_PASSWORD before using the admin account.'},{status:503});
  if(String(body?.email??'').trim().toLowerCase()!==expectedEmail||String(body?.password??'')!==expectedPassword)return NextResponse.json({error:'Admin email or password is incorrect.'},{status:401});
  const response=NextResponse.json({ok:true,user:{id:'admin',name:'Valluvan Admin',role:'admin'}});
  response.cookies.set(sessionCookieName,makeSession('admin','admin'),sessionCookieOptions);
  return response;
}
