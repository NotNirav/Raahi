import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import AppShell from '@/components/AppShell';
import { PersonaProvider } from '@/context/PersonaContext';
import './globals.css';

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFBF7] text-[#1F1720]">
        <PersonaProvider>
          <AppShell>{children}</AppShell>
        </PersonaProvider>
      </body>
    </html>
  );
}
