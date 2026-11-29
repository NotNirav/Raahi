import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Web app manifest. When the visitor has turned on Stealth Mode (cookie set by the
 * app), "Install app" produces a plain notes app instead of a branded Raahi icon.
 */
export async function GET() {
  const jar = await cookies();
  const stealth = jar.get('raahi_stealth')?.value === '1';

  const manifest = stealth
    ? {
        name: 'StudyDesk — Lecture Notes',
        short_name: 'StudyDesk',
        description: 'Lecture notes, flashcards and a study timer.',
        start_url: '/?src=pwa',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#1e293b',
        icons: [
          { src: '/stealth-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/stealth-512.png', sizes: '512x512', type: 'image/png' },
        ],
      }
    : {
        name: 'Raahi — Women Backing Women',
        short_name: 'Raahi',
        description:
          'Trust-verified solidarity social hub, micro-commute pods, discreet protection, and civic safety pulse.',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFBF7',
        theme_color: '#9D174D',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'no-store',
    },
  });
}
