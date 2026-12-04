'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import FavoriteButton from './favorite-button';

export type StoreProductCardItem = {
  id?: string;
  slug?: string;
  name: string;
  price: number;
  weight: string;
  image: string;
  sold?: boolean;
  inventory?: number;
};

export default function StoreProductCard({
  product,
  onAdd,
}: {
  product: StoreProductCardItem;
  onAdd: (product: StoreProductCardItem, quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const unavailable = Boolean(product.sold || product.inventory === 0);
  const productUrl = `/products/${product.slug ?? product.name.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

  return (
    <motion.article className="store-product" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
      <div className="store-product-photo">
        <a className="store-product-image-link" href={productUrl} aria-label={`View ${product.name}`}>
          <img
            src={product.image}
            alt={product.name}
            onError={event => {
              const image = event.currentTarget;
              if (image.dataset.fallback) {
                image.style.visibility = 'hidden';
                return;
              }
              image.dataset.fallback = 'true';
              image.src = '/images/cake.webp';
            }}
          />
        </a>
        <FavoriteButton productName={product.name} />
        {unavailable && <span className="sold-label">Sold Out</span>}
      </div>
      <div className="store-product-info">
        <small>{product.weight}</small>
        <h3><a href={productUrl}>{product.name}</a></h3>
        <b>₹{product.price.toFixed(2)}</b>
      </div>
      <div className="product-card-purchase">
        <div className="product-card-quantity" aria-label={`Quantity ${quantity}`}>
          <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))}><Minus size={15} /></button>
          <span>{quantity}</span>
          <button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => setQuantity(value => value + 1)}><Plus size={15} /></button>
        </div>
        <button className="product-add product-card-add" type="button" disabled={unavailable} onClick={() => onAdd(product, quantity)}>
          {unavailable ? 'Sold Out' : <><ShoppingCart size={19} aria-hidden="true" /> Add to Cart</>}
        </button>
      </div>
    </motion.article>
  );
}
