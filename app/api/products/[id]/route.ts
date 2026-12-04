import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { atNow,updateStore } from '@/lib/store-data';
import { sendTransactionalEmail } from '@/lib/email';
export const runtime='nodejs';
export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}){
  if(getSession(request)?.role!=='admin')return NextResponse.json({error:'Admin login required.'},{status:401});
  const {id}=await context.params;const body=await request.json().catch(()=>null);
  const result=await updateStore(async state=>{const product=state.products.find(item=>item.id===id);if(!product)return {error:'Product not found.',code:404 as const};const previous={price:product.price,inventory:product.inventory};
    if(body?.name!==undefined)product.name=String(body.name).trim();if(body?.description!==undefined)product.description=String(body.description).trim();if(body?.price!==undefined){const value=Number(body.price);if(!Number.isFinite(value)||value<=0)return {error:'Price must be greater than zero.',code:400 as const};product.price=value}if(body?.inventory!==undefined){const value=Number(body.inventory);if(!Number.isInteger(value)||value<0)return {error:'Inventory must be zero or more.',code:400 as const};product.inventory=value}if(body?.weight!==undefined)product.weight=String(body.weight).trim();if(body?.image!==undefined)product.image=String(body.image).trim();if(body?.category!==undefined)product.category=String(body.category).trim();if(body?.active!==undefined)product.active=Boolean(body.active);product.updatedAt=atNow();
    const hasFavorite=(userId:string)=>state.users.find(user=>user.id===userId)?.favorites.includes(id);
    if(previous.inventory===0&&product.inventory>0||product.price<previous.price){for(const user of state.users){if(!user.verified||!hasFavorite(user.id))continue;const back=previous.inventory===0&&product.inventory>0;await sendTransactionalEmail(state,user.email,back?`${product.name} is back in stock`:`Price drop on ${product.name}`,back?`${product.name} is back in stock. Shop now: ${new URL(`/products/${product.slug}`,request.url)}`:`The price of ${product.name} dropped from ₹${previous.price} to ₹${product.price}. Shop now: ${new URL(`/products/${product.slug}`,request.url)}`,back?'back_in_stock':'price_drop')}}
    return {product};});
  if('error'in result)return NextResponse.json({error:result.error},{status:result.code});return NextResponse.json({product:result.product});
}
export async function DELETE(request:NextRequest,context:{params:Promise<{id:string}>}){if(getSession(request)?.role!=='admin')return NextResponse.json({error:'Admin login required.'},{status:401});const {id}=await context.params;const result=await updateStore(state=>{const product=state.products.find(item=>item.id===id);if(!product)return false;product.active=false;return true});return result?NextResponse.json({ok:true}):NextResponse.json({error:'Product not found.'},{status:404});}
