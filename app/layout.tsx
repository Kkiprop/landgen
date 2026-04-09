import React from 'react';
import './globals.css';

export const metadata = {
  title: 'Landing Page Generator',
  description: 'Generate and preview AI-powered landing pages'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--app-bg)] text-[var(--app-fg)] antialiased">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.18),_transparent_32%),_radial-gradient(circle_at_top_right,_rgba(251,191,36,0.14),_transparent_30%),_linear-gradient(180deg,_rgba(255,255,255,0.72),_rgba(248,250,252,0.9))]" />
        <div className="pointer-events-none fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
        <div className="relative z-10 flex min-h-screen items-stretch justify-center px-4 py-8">
          {children}
        </div>
      </body>
    </html>
  );
}
