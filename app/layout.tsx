import type { Metadata } from 'next';
import SplashScreen from '@/components/splash-screen';
import './globals.css';

export const metadata: Metadata = {
  title: 'Valluvan Bakery & Cafe',
  description: 'Discover freshly baked favourites and traditional treats from Valluvan Bakery & Cafe.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SplashScreen />{children}</body></html>;
}
