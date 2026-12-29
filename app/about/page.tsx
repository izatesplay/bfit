import type { Metadata } from 'next';
import AboutPageView from '@/components/pages/AboutPageView';

export const metadata: Metadata = {
  title: 'درباره ما | bfit club',
  description: 'آشنایی با فضای گیم‌نت bfit club، سیستم‌های PC، کنسول‌های PS5 و اتاق VIP اختصاصی',
};

export default function AboutPage() {
  return <AboutPageView />;
}
