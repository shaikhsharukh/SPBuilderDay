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

const siteOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: 'KOPI KOMBAT: SG Arcade | 3D 1v1 Singlish Online Fighter',
  description:
    'Real-time 3D 1-vs-1 online Street-Fighter-style Singapore arcade brawler powered by Three.js WebGPU & Supabase Realtime — with live Singlish roasting!',
  openGraph: {
    title: 'KOPI KOMBAT: SG Arcade | 3D 1v1 Singlish Online Fighter',
    description:
      'Fight 1v1 online in 3D inside a Neon Hawker Sky-Arena and roast your opponent in authentic Singlish slang!',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KOPI KOMBAT: SG Arcade',
    description:
      '3D 1v1 Street-Fighter-style Singapore arcade brawler with live Singlish roasting.',
  },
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
