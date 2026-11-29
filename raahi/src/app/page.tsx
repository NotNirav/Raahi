import React, { Suspense } from 'react';
import LandingPage from '@/components/LandingPage';

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 text-sm font-semibold text-[#5C5563]">
          Loading Raahi…
        </div>
      }
    >
      <LandingPage />
    </Suspense>
  );
}
