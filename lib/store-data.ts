import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { productImageFor } from './product-images';

export type Product = { id: string; slug: string; name: string; description: string; price: number; weight: string; image: string; category: string; inventory: number; active: boolean; updatedAt: string };
export type User = { id: string; name: string; email: string; phone: string; passwordHash: string; verified: boolean; otpHash?: string; otpExpiresAt?: string; otpAttempts?: number; birthday?: string; anniversary?: string; favorites: string[]; loyaltyPoints: number; createdAt: string };
export type CartItem = { productId: string; name: string; price: number; quantity: number; image: string; weight: string };
export type Cart = { id: string; userId?: string; email?: string; items: CartItem[]; updatedAt: string; reminderSentAt?: string };
export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'delivery_delayed' | 'delivery_failed' | 'return_requested' | 'return_approved' | 'replacement_sent' | 'refund_processing' | 'refunded' | 'cancelled';
export type Order = { id: string; userId?: string; customer: { name: string; email: string; phone: string; address: string; city: string; state: string; pincode: string }; items: CartItem[]; subtotal: number; discount?: number; couponCode?: string; shipping: number; amount: number; paymentMethod: string; paymentStatus: 'pending' | 'succeeded' | 'failed' | 'refunded'; status: OrderStatus; trackingUrl?: string; rewardsCredited?: boolean; reviewToken?: string; reviewSubmitted?: boolean; events: { status: OrderStatus; message: string; at: string }[]; createdAt: string; updatedAt: string };
export type OutboxMessage = { id: string; to: string; subject: string; body: string; kind: string; createdAt: string; read: boolean };
export type SupportTicket = { id:string; userId:string; email:string; subject:string; message:string; status:'open'|'in_progress'|'resolved'; reply?:string; createdAt:string; updatedAt:string };
export type Coupon = { code:string; email:string; discountPercent:number; expiresAt:string; usedAt?:string; kind:string };
export type Review = { id:string; orderId:string; customerName:string; rating:number; message:string; createdAt:string };
export type StoreState = { users: User[]; products: Product[]; carts: Cart[]; orders: Order[]; outbox: OutboxMessage[]; tickets:SupportTicket[]; coupons:Coupon[]; reviews:Review[] };

const dataDir = path.join(process.cwd(), '.local-data');
const dataFile = path.join(dataDir, 'store.json');
const now = () => new Date().toISOString();
const seedProducts: Product[] = [
  ['ghee-cake','Ghee Cake','Soft, rich ghee cake baked fresh for a comforting treat.',50,'75gms','Bakes',30],
  ['mixture','Mixture','A crisp, savoury mix with a traditional spice blend.',110,'250gms','Savories',24],
  ['thenkuzhal-murukku','Thenkuzhal Murukku','Light, crunchy rice flour murukku.',125,'250gms','Savories',20],
  ['kaju-katli','Kaju Katli','Delicate cashew sweet finished with a fine silver leaf.',350,'250gms','Sweets',18],
  ['badam-rose-ladoo','Badam Rose Ladoo','Almond and rose ladoos for gifting or sharing.',350,'250gms','Sweets',14],
  ['assorted-sweets','Assorted Sweets','A selection of traditional favourites.',300,'400gms','Sweets',22],
  ['bun-butter-jam','Bun Butter Jam','Freshly baked bun with butter and fruit jam.',80,'2PC','Bakes',16],
  ['onion-thokku','Onion Thokku','Slow-cooked onion thokku with a balanced, tangy spice.',135,'300gms','Podi & Thokku',12],
  ['paruppu-podi','Paruppu Podi','Roasted lentil podi for a quick, flavourful meal.',60,'120gms','Podi & Thokku',20],
  ['idly-podi','Idly Podi','A traditional spice powder for idli and dosa.',70,'120gms','Podi & Thokku',20],
  ['garlic-podi','Garlic Podi','Aromatic garlic podi with a savoury finish.',65,'120gms','Podi & Thokku',16],
  ['rasam-podi','Rasam Podi','A warming spice blend for everyday rasam.',65,'120gms','Podi & Thokku',16],
  ['mango-pickle','Mango Pickle','Tangy mango pickle with traditional spices.',140,'300gms','Podi & Thokku',12],
  ['lemon-pickle','Lemon Pickle','Bright, tangy lemon pickle.',130,'300gms','Podi & Thokku',12],
  ['garlic-pickle','Garlic Pickle','Whole garlic cloves in a savoury pickle.',150,'300gms','Podi & Thokku',12],
  ['bombay-mixture','Bombay Mixture','A crisp, savoury mix with a gentle spice kick.',120,'250gms','Savories',20],
  ['gulkand-cashew-biscuit','Gulkand Cashew Biscuit','Buttery biscuits with cashew and fragrant gulkand.',350,'250gms','Bakes',12],
  ['elite-ghee-sweets','Elite Ghee Sweets','A rich selection of ghee-finished sweets.',185,'250gms','Sweets',12],
  ['banana-cake','Banana Cake','Soft banana cake baked for a quick tea-time treat.',50,'75gms','Bakes',16],
  ['butter-cookies','Butter Cookies','Crisp, buttery cookies baked in small batches.',75,'150gms','Bakes',18],
  ['signature-combo','Signature Combo','A thoughtfully packed assortment of Valluvan favourites.',805,'725gms','Gifting',12],
  ['royal-gift-box','Royal Gift Box','A festive gift box filled with traditional treats.',600,'350gms','Gifting',12],
  ['majestic-gift-box','Majestic Gift Box','A premium selection of sweets for special moments.',620,'400gms','Gifting',12],
  ['supreme-gift-box','Supreme Gift Box','A generous gift assortment made for sharing.',1200,'1kg','Gifting',8],
].map(([slug,name,description,price,weight,category,inventory])=>({id:String(slug),slug:String(slug),name:String(name),description:String(description),price:Number(price),weight:String(weight),image:productImageFor(String(name),String(category)),category:String(category),inventory:Number(inventory),active:true,updatedAt:now()}));

const blankState = (): StoreState => ({ users: [], products: seedProducts, carts: [], orders: [], outbox: [], tickets:[], coupons:[], reviews:[] });
let writeQueue: Promise<unknown> = Promise.resolve();

async function loadState(): Promise<StoreState> {
  await mkdir(dataDir, { recursive: true });
  try {
    const saved = JSON.parse(await readFile(dataFile, 'utf8')) as Partial<StoreState>;
    const fallback = blankState();
    const products = saved.products?.length ? [...saved.products] : [...fallback.products];
    // Keep admin edits for existing products while making newly seeded products
    // available to stores that already have a local data file.
    const knownSlugs = new Set(products.map(product => product.slug));
    for (const product of fallback.products) if (!knownSlugs.has(product.slug)) products.push(product);
    return {
      ...fallback,
      ...saved,
      users: saved.users ?? fallback.users,
      products,
      carts: saved.carts ?? fallback.carts,
      orders: saved.orders ?? fallback.orders,
      outbox: saved.outbox ?? fallback.outbox,
      tickets: saved.tickets ?? fallback.tickets,
      coupons: saved.coupons ?? fallback.coupons,
      reviews: saved.reviews ?? fallback.reviews,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const fresh = blankState();
    await writeFile(dataFile, JSON.stringify(fresh, null, 2), 'utf8');
    return fresh;
  }
}

export async function readStore(): Promise<StoreState> {
  await writeQueue;
  return loadState();
}

export function updateStore<T>(mutate: (state: StoreState) => T | Promise<T>): Promise<T> {
  const job = writeQueue.then(async () => {
    const state = await loadState();
    const result = await mutate(state);
    const temporary = `${dataFile}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(state, null, 2), 'utf8');
    await rename(temporary, dataFile);
    return result;
  });
  writeQueue = job.then(() => undefined, () => undefined);
  return job;
}

export function makeId(prefix: string) { return `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`; }
export function addOutbox(state: StoreState, to: string, subject: string, body: string, kind: string) {
  if (!to) return;
  state.outbox.unshift({ id: makeId('MSG'), to, subject, body, kind, createdAt: now(), read: false });
}
export function atNow() { return now(); }
