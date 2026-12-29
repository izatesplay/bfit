import type { Metadata } from 'next';
import { Vazirmatn, Outfit } from 'next/font/google';
import './globals.css';
import { buildPublicState, readDb } from '@/lib/store';
import BfitSiteProvider from '@/components/BfitSiteProvider';

export const dynamic = 'force-dynamic';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'bfit club | گیم‌نت و کلاب اختصاصی PC و PS5',
  description:
    'سامانه مدرن نمایش زنده ظرفیت، رزرو سانس‌های PC و PS5 و اتاق VIP، مجله گیمینگ و پنل مدیریت پیشرفته گیم‌نت bfit club',
  openGraph: {
    title: 'bfit club | گیم‌نت و کلاب اختصاصی PC و PS5',
    description:
      'سامانه مدرن نمایش زنده ظرفیت، رزرو سانس‌های PC و PS5 و اتاق VIP، مجله گیمینگ و پنل مدیریت پیشرفته گیم‌نت bfit club',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'bfit club | گیم‌نت و کلاب اختصاصی PC و PS5',
    description:
      'سامانه مدرن نمایش زنده ظرفیت، رزرو سانس‌های PC و PS5 و اتاق VIP، مجله گیمینگ و پنل مدیریت پیشرفته گیم‌نت bfit club',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const db = await readDb();
  const initialState = buildPublicState(db);

  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${outfit.variable}`}>
      <body
        suppressHydrationWarning
        className="font-[family-name:var(--font-vazirmatn)] antialiased min-h-screen bg-[#070b14] text-slate-100"
      >
        <BfitSiteProvider initialState={initialState}>{children}</BfitSiteProvider>
      </body>
    </html>
  );
}
