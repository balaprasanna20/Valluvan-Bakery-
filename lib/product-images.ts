const productImages = {
  sweets: '/images/indian-sweets.webp',
  laddu: '/images/laddu.webp',
  gulabJamun: '/images/gulab-jamun.webp',
  murukku: '/images/murukku.webp',
  vadai: '/images/vadai.webp',
  samosa: '/images/samosa.webp',
  snackMix: '/images/snack-mix.webp',
  bread: '/images/bread.webp',
  pastries: '/images/croissants.webp',
  cookies: '/images/cookies.webp',
  cake: '/images/cake.webp',
  pickle: '/images/pickle.webp',
  spices: '/images/spices.webp',
};

export function productImageFor(name: string, category?: string): string {
  const product = name.toLowerCase();
  const group = category?.toLowerCase() ?? '';

  if (group.includes('gift') || /gift|combo/.test(product)) return productImages.sweets;
  if (/pickle|thokku/.test(product)) return productImages.pickle;
  if (/podi|rasam/.test(product)) return productImages.spices;
  if (/murukku|muruku/.test(product)) return productImages.murukku;
  if (/mixture/.test(product)) return productImages.snackMix;
  if (/samosa/.test(product)) return productImages.samosa;
  if (/vadai/.test(product) || group.includes('savor')) return productImages.vadai;
  if (/ladoo|laddu|boondi/.test(product)) return productImages.laddu;
  if (/gulab|jamun/.test(product)) return productImages.gulabJamun;
  if (/kaju|assorted|sweet|katli|halwa/.test(product)) return productImages.sweets;
  if (/cookie|biscuit/.test(product)) return productImages.cookies;
  if (/cake/.test(product)) return productImages.cake;
  if (/bun|bread/.test(product)) return productImages.bread;
  if (group.includes('bake')) return productImages.pastries;
  return productImages.sweets;
}

export const bakeryHeroImage = '/images/bakery-hero.webp';
