import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { sendTransactionalEmail } from '@/lib/email';
import { atNow, makeId, readStore, updateStore } from '@/lib/store-data';
import type { CartItem, Order } from '@/lib/store-data';

export const runtime = 'nodejs';
const slugify = (value: string) => value.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) return NextResponse.json({ error: 'Log in to view orders.' }, { status: 401 });
  const state = await readStore();
  const orders = session.role === 'admin' ? state.orders : state.orders.filter(order => order.userId === session.id);
  return NextResponse.json({ orders: orders.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)) });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const session = getSession(request);
  const customer = body?.customer;
  if (!customer || !String(customer.name ?? '').trim() || !/^\S+@\S+\.\S+$/.test(String(customer.email ?? '')) || !String(customer.phone ?? '').trim() || !String(customer.address ?? '').trim() || !String(customer.pincode ?? '').trim()) {
    return NextResponse.json({ error: 'Complete all delivery details before placing the order.' }, { status: 400 });
  }
  if (!Array.isArray(body?.items) || !body.items.length) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
  const method = String(body.paymentMethod ?? 'upi');
  if (!['upi','card','cod'].includes(method)) return NextResponse.json({ error: 'Choose a valid payment method.' }, { status: 400 });
  if (session?.role === 'user') {
    const state = await readStore();
    const signedInUser = state.users.find(user => user.id === session.id);
    if (!signedInUser || signedInUser.email !== String(customer.email).trim().toLowerCase()) {
      return NextResponse.json({ error: 'Use the email address linked to your signed-in account, or sign out before checking out.' }, { status: 400 });
    }
  }

  const result = await updateStore(async state => {
    const orderItems: CartItem[] = [];
    for (const requested of body.items as Array<{name?:string;productId?:string;quantity?:number}>) {
      const product = state.products.find(entry => entry.active && entry.slug === slugify(String(requested.productId ?? requested.name ?? '')));
      const quantity = Math.floor(Number(requested.quantity));
      if (!product || !Number.isFinite(quantity) || quantity < 1 || quantity > 50) return { error: `We could not add ${requested.name ?? 'one item'} to this order. Please refresh your cart.`, code: 400 as const };
      if (product.inventory < quantity) return { error: `${product.name} has only ${product.inventory} left in stock.`, code: 409 as const };
      orderItems.push({ productId: product.id, name: product.name, price: product.price, quantity, image: product.image, weight: product.weight });
    }
    const subtotal = orderItems.reduce((sum,item)=>sum+item.price*item.quantity,0);
    const email = String(customer.email).trim().toLowerCase();
    const couponCode = String(body.couponCode ?? '').trim().toUpperCase();
    const coupon = couponCode ? state.coupons.find(item=>item.code===couponCode&&item.email===email&&!item.usedAt&&new Date(item.expiresAt).getTime()>Date.now()) : undefined;
    if (couponCode && !coupon) return { error: 'This coupon is invalid, expired, already used, or linked to another email.', code: 400 as const };
    const discount = coupon ? Math.round(subtotal*coupon.discountPercent)/100 : 0;
    const shipping = subtotal >= 500 ? 0 : 40;
    const amount = Math.max(0,subtotal-discount+shipping);
    const user = session?.role === 'user' ? state.users.find(entry => entry.id === session.id) : undefined;
    const paymentFailed = method !== 'cod' && body.testOutcome === 'failed';
    const id = makeId('VALL');
    const timestamp = atNow();
    const status = 'placed' as const;
    const order: Order = {
      id, userId: user?.id,
      customer: { name: String(customer.name).trim(), email, phone: String(customer.phone).trim(), address: String(customer.address).trim(), city: String(customer.city ?? '').trim(), state: String(customer.state ?? '').trim(), pincode: String(customer.pincode).trim() },
      items: orderItems, subtotal, discount, couponCode: coupon?.code, shipping, amount, paymentMethod: method,
      paymentStatus: paymentFailed ? 'failed' : method === 'cod' ? 'pending' : 'succeeded', status,
      events: [{ status, message: paymentFailed ? 'Payment failed; retry payment to confirm this order.' : 'Order placed successfully.', at: timestamp }],
      createdAt: timestamp, updatedAt: timestamp,
    };
    state.orders.unshift(order);
    if (!paymentFailed) {
      for (const item of orderItems) { const product = state.products.find(entry=>entry.id===item.productId)!; product.inventory -= item.quantity; }
      if (coupon) coupon.usedAt = timestamp;
      state.carts = state.carts.filter(cart=>cart.userId!==user?.id);
      await sendTransactionalEmail(state, email, `Order confirmed - ${id}`, `Thank you ${order.customer.name}! Order ${id} is confirmed.\nItems: ${orderItems.map(item=>`${item.name} x ${item.quantity}`).join(', ')}\nSubtotal: INR ${subtotal.toFixed(2)}\nDiscount: INR ${discount.toFixed(2)}\nDelivery: INR ${shipping.toFixed(2)}\nTotal: INR ${amount.toFixed(2)}\nWe will email you as your order is packed and shipped.`, 'order_confirmation');
      if (method !== 'cod') await sendTransactionalEmail(state,email,`Payment successful - ${id}`,`Your test-mode payment of INR ${amount.toFixed(2)} succeeded for order ${id}.`,'payment_success');
    } else {
      await sendTransactionalEmail(state, email, `Payment failed for ${id}`, `We could not complete payment for order ${id}. Your cart is unchanged. Please retry payment.`, 'payment_failed');
    }
    return { order };
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.code });
  return NextResponse.json({ order: result.order, payment: result.order.paymentStatus, ...(result.order.paymentStatus === 'failed' ? { error: 'The test payment failed. Your cart is unchanged; retry or choose another payment method.' } : {}) }, { status: result.order.paymentStatus === 'failed' ? 402 : 201 });
}
