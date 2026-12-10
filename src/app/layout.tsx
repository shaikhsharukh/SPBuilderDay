import type { Metadata } from 'next';
import { Chakra_Petch, JetBrains_Mono, Russo_One } from 'next/font/google';
import './globals.css';

const chakra = Chakra_Petch({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-chakra',
});

const russo = Russo_One({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-russo',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'KOPI KOMBAT: SG Arcade | 3D 1v1 Singlish Online Fighter',
  description:
    'Real-time 3D 1-vs-1 online Street-Fighter-style Singapore arcade brawler powered by Three.js WebGPU & Supabase Realtime — with live Singlish roasting!',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${chakra.variable} ${russo.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-[#070517] text-slate-100 antialiased selection:bg-amber-400 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
