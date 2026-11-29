import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import AppShell from '@/components/AppShell';
import { PersonaProvider } from '@/context/PersonaContext';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const editorialSerif = Playfair_Display({
  variable: '--font-editorial-serif',
  subsets: ['latin'],
  weight: ['600', '700', '800'],
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: '#9D174D',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Raahi — Women Backing Women',
  description:
    'Trust-verified solidarity social hub, micro-commute pods, discreet protection, and civic safety pulse for Pune.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${editorialSerif.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col text-[#1F1B24]">
        <PersonaProvider>
          <AppShell>{children}</AppShell>
        </PersonaProvider>
      </body>
    </html>
  );
}
