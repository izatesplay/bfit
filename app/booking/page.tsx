import type { Metadata } from 'next';
import { Suspense } from 'react';
import BookingPageView from '@/components/pages/BookingPageView';

export const metadata: Metadata = {
  title: 'ظرفیت زنده و رزرو سانس | bfit club',
  description: 'مشاهده وضعیت زنده سیستم‌های PC، کنسول‌های PS5 و اتاق VIP و رزرو هم‌زمان سانس با تاریخ شمسی',
};

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <BookingPageView />
    </Suspense>
  );
}
