import { NextRequest,NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readStore } from '@/lib/store-data';

export const runtime='nodejs';
function pdfEscape(value:string){return value.replace(/[^\x20-\x7e]/g,'?').replace(/([\\()])/g,'\\$1')}
function makePdf(lines:string[]){
  const commands=['BT','/F1 12 Tf','52 790 Td','16 TL',...lines.flatMap((line,index)=>index?['T*',`(${pdfEscape(line)}) Tj`]:[`(${pdfEscape(line)}) Tj`]),'ET'].join('\n');
  const stream=Buffer.from(commands,'ascii');
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream.toString('ascii')}\nendstream`,
  ];
  let pdf='%PDF-1.4\n';const offsets=[0];
  for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf,'ascii'));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`}
  const xref=Buffer.byteLength(pdf,'ascii');pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(const offset of offsets.slice(1))pdf+=`${String(offset).padStart(10,'0')} 00000 n \n`;
  pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf,'ascii');
}
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
  const session=getSession(request);if(!session)return NextResponse.json({error:'Log in to download this invoice.'},{status:401});
  const {id}=await context.params;const state=await readStore();const order=state.orders.find(item=>item.id===id);
  if(!order)return NextResponse.json({error:'Order not found.'},{status:404});
  if(session.role!=='admin'&&order.userId!==session.id)return NextResponse.json({error:'This order belongs to another account.'},{status:403});
  const lines=['VALLUVAN BAKERY & CAFE','INVOICE',`Invoice / Order: ${order.id}`,`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`,`Customer: ${order.customer.name}`,`Email: ${order.customer.email}`,`Address: ${order.customer.address}, ${order.customer.city}, ${order.customer.state} ${order.customer.pincode}`,'','ITEMS',...order.items.map(item=>`${item.name} (${item.weight}) x ${item.quantity} - INR ${(item.price*item.quantity).toFixed(2)}`),`Subtotal: INR ${order.subtotal.toFixed(2)}`,`Discount${order.couponCode?` (${order.couponCode})`:''}: -INR ${(order.discount??0).toFixed(2)}`,`Delivery: INR ${order.shipping.toFixed(2)}`,`Total: INR ${order.amount.toFixed(2)}`,`Payment: ${order.paymentMethod} / ${order.paymentStatus}`,`Order status: ${order.status}`,'','Thank you for your order.'];
  const pdf=makePdf(lines);return new NextResponse(new Uint8Array(pdf),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="invoice-${id}.pdf"`,'Cache-Control':'private, no-store'}});
}
