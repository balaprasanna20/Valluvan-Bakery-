import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow, updateStore, type OrderStatus } from '@/lib/store-data';

export const runtime = 'nodejs';
const messages: Record<OrderStatus,string> = {
  placed:'Your order has been confirmed.', packed:'Your order is packed and ready to ship.', shipped:'Your order is on the way.', out_for_delivery:'Your order is out for delivery today.', delivered:'Your order has been delivered. We hope you enjoy it!',
  delivery_delayed:'Your delivery is delayed. We will update you with the new delivery estimate.', delivery_failed:'We could not complete delivery. Please contact support to arrange another attempt.',
  return_requested:'Your return request has been received.', return_approved:'Your return request has been approved.', replacement_sent:'Your replacement order has been shipped.', refund_processing:'Your refund is being processed.', refunded:'Your refund has been completed.', cancelled:'Your order has been cancelled.',
};
const allowed = new Set<OrderStatus>(Object.keys(messages) as OrderStatus[]);

export async function GET(request: NextRequest, context: { params: Promise<{id:string}> }) {
  const session=getSession(request); if(!session)return NextResponse.json({error:'Log in to view this order.'},{status:401});
  const {id}=await context.params;
  const result=await updateStore(state=>{const order=state.orders.find(entry=>entry.id===id);if(!order)return {error:'Order not found.',code:404 as const};if(session.role!=='admin'&&order.userId!==session.id)return {error:'This order belongs to another account.',code:403 as const};return {order}});
  if('error' in result)return NextResponse.json({error:result.error},{status:result.code});
  return NextResponse.json({order:result.order});
}

export async function PATCH(request: NextRequest, context: { params: Promise<{id:string}> }) {
  const session=getSession(request); if(!session)return NextResponse.json({error:'Log in to update this order.'},{status:401});
  const body=await request.json().catch(()=>null);const status=String(body?.status ?? '') as OrderStatus;const {id}=await context.params;
  if(!allowed.has(status))return NextResponse.json({error:'Invalid order status.'},{status:400});
  const result=await updateStore(async state=>{
    const order=state.orders.find(entry=>entry.id===id);if(!order)return {error:'Order not found.',code:404 as const};
    if(session.role!=='admin'){
      if(order.userId!==session.id)return {error:'This order belongs to another account.',code:403 as const};
      const deliveredAt=order.events.findLast(event=>event.status==='delivered')?.at;
      if(status!=='return_requested'||order.status!=='delivered'||!deliveredAt||Date.now()-new Date(deliveredAt).getTime()>7*86400000)return {error:'Returns can be requested within 7 days of delivery.',code:400 as const};
    }
    if(status==='shipped'||status==='replacement_sent')order.trackingUrl=String(body?.trackingUrl??'').trim()||order.trackingUrl;
    order.status=status;order.updatedAt=atNow();order.events.push({status,message:messages[status],at:order.updatedAt});
    if(status==='refunded')order.paymentStatus='refunded';
    if(status==='delivered'&&order.userId&&!order.rewardsCredited){const user=state.users.find(entry=>entry.id===order.userId);if(user){const points=Math.max(1,Math.floor(order.amount/100));user.loyaltyPoints+=points;order.rewardsCredited=true;await sendTransactionalEmail(state,user.email,'Valluvan rewards added',`${points} loyalty points were added to your account. Your new balance is ${user.loyaltyPoints} points.`,'loyalty_update')}}
    let bodyText=messages[status];if(order.trackingUrl&&(status==='shipped'||status==='replacement_sent'))bodyText+=` Track your parcel: ${order.trackingUrl}`;
    await sendTransactionalEmail(state,order.customer.email,`${status.replaceAll('_',' ')} - order ${id}`,bodyText,`order_${status}`);
    return {order};
  });
  if('error' in result)return NextResponse.json({error:result.error},{status:result.code});
  return NextResponse.json({order:result.order});
}
