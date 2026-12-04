import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readStore } from '@/lib/store-data';
export async function GET(request:NextRequest){if(getSession(request)?.role!=='admin')return NextResponse.json({error:'Admin login required.'},{status:401});const state=await readStore();return NextResponse.json({messages:state.outbox});}
