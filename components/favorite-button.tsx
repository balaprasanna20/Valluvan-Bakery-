'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';

const storageKey = 'valluvan-demo-favorites';

export default function FavoriteButton({ productName }: { productName: string }) {
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    try {
      const favorites = JSON.parse(localStorage.getItem(storageKey) || '[]') as string[];
      setFavorite(favorites.includes(productName));
    } catch {
      setFavorite(false);
    }
    fetch('/api/favorites').then(response=>response.json()).then(data=>{if(data.authenticated)setFavorite((data.favorites as string[]).includes(productName.toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')))}).catch(()=>{});
  }, [productName]);

  const toggleFavorite = () => {
    setFavorite(current => {
      const favorites = new Set<string>();
      try {
        (JSON.parse(localStorage.getItem(storageKey) || '[]') as string[]).forEach(name => favorites.add(name));
      } catch {}
      if (current) favorites.delete(productName);
      else favorites.add(productName);
      localStorage.setItem(storageKey, JSON.stringify([...favorites]));
      window.dispatchEvent(new Event('valluvan-favorites-changed'));
      fetch('/api/favorites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:productName.toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),favorite:!current})}).catch(()=>{});
      return !current;
    });
  };

  return (
    <button
      type="button"
      className={`product-favorite${favorite ? ' is-favorite' : ''}`}
      aria-label={favorite ? `Remove ${productName} from favorites` : `Add ${productName} to favorites`}
      aria-pressed={favorite}
      onClick={toggleFavorite}
    >
      <Heart size={21} strokeWidth={2.2} fill={favorite ? 'currentColor' : 'none'} />
    </button>
  );
}
