import type { Metadata } from 'next';
import { DM_Sans, Plus_Jakarta_Sans, Noto_Naskh_Arabic } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const notoNaskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ur',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'HOMIGO CARE — Because Care Begins at Home',
  description: 'Verified home doctors, registered nurses, and digital health records.',
  icons: {
    icon: '/brand/favicon.ico',
    apple: '/brand/apple-touch-icon.png',
  },
  openGraph: {
    title: 'HOMIGO CARE',
    description: 'Because Care Begins at Home — Verified home doctors, registered nurses, and digital health records.',
    type: 'website',
    images: ['/brand/og-image-1200x630.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HOMIGO CARE',
    description: 'Because Care Begins at Home.',
    images: ['/brand/og-image-1200x630.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${dmSans.variable} ${notoNaskh.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#f7fafa] text-[#0e2024] dark:bg-[#071114] dark:text-[#ebf3f5] transition-colors duration-200"
      >
        {children}
      </body>
    </html>
  );
}
