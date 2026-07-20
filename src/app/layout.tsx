import type { Metadata, Viewport } from 'next';
import './globals.css';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { TripStoreProvider } from '@/lib/store/useTripStore';

export const metadata: Metadata = {
  title: 'TripSplit - Vacation & Trip Expense Splitter',
  description: 'Split trip expenses easily with friends. Beach & ocean vacation themed expense splitter with smart debt simplification.',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B4965',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen pb-20 md:pb-8 bg-[#FDF6E3] text-[#1C2D37] antialiased selection:bg-[#4FB8A6] selection:text-white">
        <TripStoreProvider>
          <div className="wave-divider"></div>
          {children}
          <MobileBottomNav />
        </TripStoreProvider>
      </body>
    </html>
  );
}
