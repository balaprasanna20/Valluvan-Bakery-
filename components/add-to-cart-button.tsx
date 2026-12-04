'use client';

import { ShoppingBag } from 'lucide-react';

export default function AddToCartButton({product}:{product:{id:string;name:string;price:number;weight:string;image:string}}){
  function add(){try{const key='valluvan-demo-cart';const items=JSON.parse(localStorage.getItem(key)||'[]') as Array<{name:string;quantity:number}>;const existing=items.find(item=>item.name===product.name);if(existing)existing.quantity+=1;else items.push({...product,quantity:1});localStorage.setItem(key,JSON.stringify(items));window.location.assign('/?cart=open')}catch{window.location.assign('/?cart=open')}}
  return <button className="product-add detail-add" onClick={add}><ShoppingBag size={17}/> Add to cart - ₹{product.price.toFixed(2)}</button>;
}
