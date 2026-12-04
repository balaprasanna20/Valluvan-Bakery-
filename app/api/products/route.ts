import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readStore,updateStore } from '@/lib/store-data';
import { sendTransactionalEmail } from '@/lib/email';
import { productImageFor } from '@/lib/product-images';
export const runtime='nodejs';
export async function GET(request:NextRequest){const session=getSession(request);const state=await readStore();const products=state.products.filter(product=>product.active||session?.role==='admin');return NextResponse.json({products});}
export async function POST(request:NextRequest){
  const session=getSession(request);if(session?.role!=='admin')return NextResponse.json({error:'Admin login required.'},{status:401});
  const body=await request.json().catch(()=>null);const name=String(body?.name??'').trim();const slug=String(body?.slug??name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));const price=Number(body?.price);const inventory=Number(body?.inventory);
  if(name.length<2||!slug||!Number.isFinite(price)||price<=0||!Number.isInteger(inventory)||inventory<0)return NextResponse.json({error:'Enter a product name, positive price, and whole-number inventory.'},{status:400});
  const result=await updateStore(async state=>{if(state.products.some(item=>item.slug===slug))return {error:'A product with this name already exists.'};const category=String(body?.category??'Bakes').trim();const image=String(body?.image??'').trim()||productImageFor(name,category);const product={id:slug,slug,name,description:String(body?.description??'').trim(),price,weight:String(body?.weight??'').trim(),image,category,inventory,active:body?.active!==false,updatedAt:new Date().toISOString()};state.products.unshift(product);return {product}});
  if('error'in result)return NextResponse.json({error:result.error},{status:409});return NextResponse.json({product:result.product},{status:201});
}
