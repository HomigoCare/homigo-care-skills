import type { Metadata } from 'next';
import { Manrope, IBM_Plex_Sans, Noto_Nastaliq_Urdu, IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-en',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body-en',
  display: 'swap',
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ur-display',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ur-ui',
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
      className={`${manrope.variable} ${ibmPlexSans.variable} ${notoNastaliq.variable} ${ibmPlexArabic.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#f5f8f8] text-[#0e2024] dark:bg-[#071114] dark:text-[#ebf3f5] transition-colors duration-200"
      >
        {children}
      </body>
    </html>
  );
}
