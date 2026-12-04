'use client';

import { useEffect, useState, type SyntheticEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ShoppingBag, Menu, X, ArrowRight, Plus, Minus } from 'lucide-react';
import StoreProductCard from './store-product-card';
import { bakeryHeroImage, productImageFor } from '@/lib/product-images';

type Product = { id?:string; slug?:string; name:string; price:number; weight:string; image:string; description?:string; category?:string; inventory?:number; active?:boolean };
type CartLine = Product & { quantity:number };
function recoverCollectionImage(event:SyntheticEvent<HTMLImageElement>){const image=event.currentTarget;if(image.dataset.fallback){image.style.visibility='hidden';return}image.dataset.fallback='true';image.src=productImageFor('Ghee Cake','Bakes')}
const photos={
  ghee:productImageFor('Ghee Cake','Bakes'),
  mixture:productImageFor('Mixture','Savories'),
  murukku:productImageFor('Thenkuzhal Murukku','Savories'),
  cookies:productImageFor('Butter Cookies','Bakes'),
  kaju:productImageFor('Kaju Katli','Sweets'),
  rose:productImageFor('Badam Rose Ladoo','Sweets'),
  assorted:productImageFor('Assorted Sweets','Sweets'),
  thokku:productImageFor('Onion Thokku','Podi & Thokku'),
  podi:productImageFor('Paruppu Podi','Podi & Thokku'),
  hero:bakeryHeroImage,
  bun:productImageFor('Bun Butter Jam','Bakes'),
};
const best:Product[]=[
  {name:'Ghee Cake',price:50,weight:'75gms',image:photos.ghee},
  {name:'Mixture',price:110,weight:'250gms',image:photos.mixture},
  {name:'Thenkuzhal Muruku',price:125,weight:'250gms',image:photos.murukku},
  {name:'Bombay Mixture',price:120,weight:'250gms',image:photos.mixture},
  {name:'Gulkand Cashew Biscuit',price:350,weight:'250gms',image:photos.cookies},
  {name:'Badam Rose Ladoo',price:350,weight:'250gms',image:photos.rose},
  {name:'Kaju Katli',price:350,weight:'250gms',image:photos.kaju},
  {name:'Elite Ghee Sweets',price:185,weight:'250gms',image:photos.assorted},
];
const savouries:Product[]=[best[1],best[2],best[3],{name:'Kai Murukku',price:130,weight:'250gms',image:photos.murukku}];
const bakes:Product[]=[best[0],{name:'Bun Butter Jam',price:80,weight:'2PC',image:photos.bun},{name:'Banana Cake',price:50,weight:'75gms',image:photos.ghee},{name:'Butter Cookies',price:75,weight:'150gms',image:photos.cookies}];
const podi:Product[]=[{name:'Onion Thokku',price:135,weight:'300gms',image:photos.thokku},{name:'Paruppu Podi',price:60,weight:'120gms',image:photos.podi},{name:'Idly Podi',price:70,weight:'120gms',image:photos.podi},{name:'Garlic Podi',price:65,weight:'120gms',image:photos.podi},{name:'Rasam Podi',price:65,weight:'120gms',image:photos.podi}];
const gifts:Product[]=[{name:'Signature Combo',price:805,weight:'725gms',image:photos.assorted},{name:'Royal Gift Box',price:600,weight:'350gms',image:photos.rose},{name:'Majestic Gift Box',price:620,weight:'400gms',image:photos.kaju},{name:'Supreme Gift Box',price:1200,weight:'1kg',image:photos.assorted}];
const navSweets=['Assorted Sweets','Kovilpatti Sweets','Majestic Badam Pista & Cashew Sweets','Elite Ghee Sweets','Halwa Variety','Milk Sweets','Saffron & Ghee','Traditional Sweets'];
const toSlug=(value:string)=>value.toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const titleBySlug:Record<string,string>={'sweets':'All Sweets','savories':'Savories','bakes':'Bakes','podi-and-thokku':'Podi & Thokku','gifting':'Gifting','bread-cakes':'Bread & Cakes','breads-and-cakes':'Breads & Cakes','cookies-and-rusks':'Cookies & Rusks','assorted-sweets':'Assorted Sweets','kovilpatti-sweets':'Kovilpatti Sweets','majestic-badam-pista-cashew-sweets':'Majestic Badam Pista & Cashew Sweets','elite-ghee-sweets':'Elite Ghee Sweets','halwa-variety':'Halwa Variety','milk-sweets':'Milk Sweets','saffron-ghee':'Saffron & Ghee','traditional-sweets':'Traditional Sweets'};
function productsFor(slug:string):Product[]{
  if(slug==='savories')return savouries;
  if(slug==='bakes')return bakes;
  if(slug==='bread-cakes')return bakes.slice(0,3);
  if(slug==='breads-and-cakes')return bakes.slice(0,3);
  if(slug==='cookies-and-rusks')return [bakes[3],best[4],bakes[0]];
  if(slug==='podi-and-thokku')return podi;
  if(slug==='gifting')return gifts;
  if(slug==='assorted-sweets')return [best[4],best[5],best[6],best[7]];
  if(slug==='kovilpatti-sweets')return [best[0],best[2],best[5],best[1]];
  if(slug==='majestic-badam-pista-cashew-sweets')return [best[5],best[6],best[4],best[7]];
  if(slug==='elite-ghee-sweets'||slug==='saffron-ghee')return [best[0],best[7],best[5],best[6]];
  if(slug==='halwa-variety')return [{name:'Tirunelveli Halwa',price:125,weight:'250gms',image:photos.assorted},best[7],best[5],best[6]];
  if(slug==='milk-sweets')return [best[6],best[5],best[7],best[4]];
  if(slug==='traditional-sweets')return [best[5],best[6],best[0],best[2]];
  return best;
}

export default function CollectionView({slug}:{slug:string}){
  const title=titleBySlug[slug]||'Sweets & Treats';
  const fallbackProducts=productsFor(slug);
  const [catalog,setCatalog]=useState<Product[]|null>(null);
  const [menuOpen,setMenuOpen]=useState(false);
  const [activeDropdown,setActiveDropdown]=useState<'sweets'|'bakes'|null>(null);
  const [cartOpen,setCartOpen]=useState(false);
  const [items,setItems]=useState<CartLine[]>([]);
  const [cartLoaded,setCartLoaded]=useState(false);
  const [toast,setToast]=useState('');
  useEffect(()=>{fetch('/api/products').then(response=>response.json()).then(data=>setCatalog(data.products??[])).catch(()=>{});},[]);
  useEffect(()=>{try{const saved=localStorage.getItem('valluvan-demo-cart');if(saved)setItems(JSON.parse(saved) as CartLine[])}catch{}setCartLoaded(true)},[]);
  useEffect(()=>{if(cartLoaded)localStorage.setItem('valluvan-demo-cart',JSON.stringify(items))},[items,cartLoaded]);
  useEffect(()=>{const closeMenus=(event:PointerEvent)=>{const target=event.target as Element|null;if(!target?.closest('.store-nav-drop'))setActiveDropdown(null)};document.addEventListener('pointerdown',closeMenus);return()=>{document.removeEventListener('pointerdown',closeMenus)}},[]);
  const products=(()=>{if(!catalog)return fallbackProducts;const categoryBySlug:Record<string,string>={'savories':'Savories','bakes':'Bakes','bread-cakes':'Bakes','breads-and-cakes':'Bakes','cookies-and-rusks':'Bakes','podi-and-thokku':'Podi & Thokku','gifting':'Gifting'};if(categoryBySlug[slug])return catalog.filter(product=>product.category===categoryBySlug[slug]&&product.active!==false);if(slug==='sweets')return catalog.filter(product=>product.category==='Sweets'&&product.active!==false);const matches=fallbackProducts.map(item=>catalog.find(product=>product.slug===toSlug(item.name)&&product.active!==false)).filter((item):item is Product=>!!item);return matches.length?matches:fallbackProducts})();
  const count=items.reduce((n,item)=>n+item.quantity,0);
  const total=items.reduce((n,item)=>n+item.price*item.quantity,0);
  const toggleNavDropdown=(name:'sweets'|'bakes',trigger:HTMLButtonElement)=>{if(activeDropdown===name){setActiveDropdown(null);return}setActiveDropdown(name);window.requestAnimationFrame(()=>{const panel=trigger.parentElement?.querySelector<HTMLElement>(':scope > .store-dropdown');if(!panel)return;if(window.innerWidth<=760){panel.style.position='';panel.style.left='';panel.style.top='';panel.style.width='';panel.style.minWidth='';return}const width=Math.min(name==='sweets'?300:220,window.innerWidth-24);const rect=trigger.parentElement!.getBoundingClientRect();const left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12));panel.style.position='fixed';panel.style.left=`${left}px`;panel.style.top=`${rect.bottom}px`;panel.style.width=`${width}px`;panel.style.minWidth='0'})};
  const add=(product:Product,amount=1)=>{setItems(current=>{const found=current.find(item=>item.name===product.name);return found?current.map(item=>item.name===product.name?{...item,quantity:item.quantity+amount}:item):[...current,{...product,quantity:amount}]});setCartOpen(true);setToast(`${product.name} added to your cart`);window.setTimeout(()=>setToast(''),2200)};
  const quantity=(name:string,delta:number)=>setItems(current=>current.map(item=>item.name===name?{...item,quantity:item.quantity+delta}:item).filter(item=>item.quantity>0));
  return <main className="storefront collection-page">
    <div className="shipping-bar">Orders placed after 6PM on Fridays will be dispatched on Monday morning. <span>Inside Tamil Nadu delivery expected within 2 days.</span></div>
    <header className="store-header collection-header">
      <button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button>
      <a href="/" className="store-logo"><img src="/valluvan-logo.png" alt="Valluvan Bakery & Cafe" /></a>
      <nav className={menuOpen?'store-nav open':'store-nav'} onKeyDown={event=>{if(event.key==='Escape')setActiveDropdown(null)}}>
        <a href="/" onClick={()=>setMenuOpen(false)}>Home</a>
        <div className={`store-nav-drop collection-sweet-nav ${activeDropdown==='sweets'?'is-open':''}`}>
          <button type="button" aria-expanded={activeDropdown==='sweets'} onClick={event=>toggleNavDropdown('sweets',event.currentTarget)}>Sweets <ChevronDown size={13}/></button>
          <div className="store-dropdown collection-mega">{navSweets.map(name=><a key={name} href={`/collections/${toSlug(name)}`} onClick={()=>{setActiveDropdown(null);setMenuOpen(false)}}>{name}</a>)}</div>
        </div>
        <a href="/collections/savories" onClick={()=>setMenuOpen(false)}>Savories</a>
        <div className={`store-nav-drop collection-sweet-nav ${activeDropdown==='bakes'?'is-open':''}`}>
          <button type="button" aria-expanded={activeDropdown==='bakes'} onClick={event=>toggleNavDropdown('bakes',event.currentTarget)}>Bakes <ChevronDown size={13}/></button>
          <div className="store-dropdown compact-dropdown"><a href="/collections/breads-and-cakes" onClick={()=>{setActiveDropdown(null);setMenuOpen(false)}}>Breads &amp; Cakes</a><a href="/collections/cookies-and-rusks" onClick={()=>{setActiveDropdown(null);setMenuOpen(false)}}>Cookies &amp; Rusks</a></div>
        </div>
        <a href="/collections/podi-and-thokku" onClick={()=>setMenuOpen(false)}>Podi &amp; Thokku</a><a href="/collections/gifting" onClick={()=>setMenuOpen(false)}>Gifting</a><a href="/?track=1" onClick={()=>setMenuOpen(false)}>Track Order</a>
      </nav>
      <button className="collection-cart-button" onClick={()=>setCartOpen(true)}><ShoppingBag size={18}/><span>Cart ({count})</span></button>
    </header>
    <section className="collection-banner"><div className="collection-breadcrumb"><a href="/">Home</a><span>/</span><span>{title}</span></div><h1>{title}</h1><p>Shop authentic sweets, savouries and treats from Valluvan Bakery & Cafe.</p></section>
    <section className="collection-main"><div className="collection-heading"><div><span>VALLUVAN BAKERY & CAFE</span><h2>{title}</h2></div><small>{products.length} products</small></div><div className="collection-chips"><a href="/collections/sweets">All Sweets</a><a href="/collections/savories">Savories</a><a href="/collections/bakes">Bakes</a><a href="/collections/podi-and-thokku">Podi &amp; Thokku</a><a href="/collections/gifting">Gift Boxes</a></div><div className="store-product-grid">{products.map(product=><StoreProductCard product={product} key={product.slug??product.name} onAdd={add}/>)}</div><div className="collection-return"><a href="/">Continue browsing the homepage <ArrowRight size={15}/></a></div></section>
    <footer className="store-footer collection-footer"><div className="footer-promise">A little something lovely, freshly made for you.</div><div className="footer-bottom"><span>© Valluvan Bakery &amp; Cafe</span><span><a href="/">Home</a> · <a href="/collections/gifting">Gifting</a></span></div></footer>
    <AnimatePresence>{cartOpen&&<><motion.button className="cart-scrim" aria-label="Close cart" onClick={()=>setCartOpen(false)} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/><motion.aside className="cart-panel" initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'spring',damping:28,stiffness:260}}><button className="cart-close" onClick={()=>setCartOpen(false)} aria-label="Close cart"><X size={19}/></button><div className="cart-heading"><div><small>VALLUVAN BAKERY & CAFE</small><h3>Shopping Cart <span>({count})</span></h3></div><ShoppingBag size={22}/></div>{items.length===0?<div className="empty-cart"><ShoppingBag size={36}/><p>Your cart is currently empty.</p><button onClick={()=>setCartOpen(false)}>Continue Shopping</button></div>:<><div className="drawer-items">{items.map(item=><div className="drawer-item" key={item.name}><img src={item.image} alt={item.name} onError={recoverCollectionImage}/><div className="drawer-item-info"><b>{item.name}</b><small>{item.weight}</small><strong>₹{item.price}.00</strong><div className="quantity-control"><button onClick={()=>quantity(item.name,-1)} aria-label="Decrease quantity"><Minus size={13}/></button><span>{item.quantity}</span><button onClick={()=>quantity(item.name,1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div><button className="remove-item" onClick={()=>setItems(current=>current.filter(line=>line.name!==item.name))} aria-label="Remove item"><X size={15}/></button></div>)}</div><div className="drawer-checkout"><div className="cart-total grand-total"><span>Total</span><b>₹{total.toFixed(2)}</b></div><a className="cart-action filled collection-checkout" href="/?cart=open">Continue to checkout <ArrowRight size={16}/></a><small className="secure-note">Demo checkout  -  No real payment is processed</small></div></>}</motion.aside></>}</AnimatePresence>
    <AnimatePresence>{toast&&<motion.div className="collection-toast" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><ShoppingBag size={16}/>{toast}</motion.div>}</AnimatePresence>
  </main>;
}

