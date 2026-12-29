import type { Metadata } from 'next';
import AdminPageView from '@/components/pages/AdminPageView';

export const metadata: Metadata = {
  title: 'پنل مدیریت | bfit club',
  description: 'پنل مدیریت دستگاه‌ها، رزروها، کاربران، گزارش‌ها و تنظیمات باشگاه bfit club',
};

export default function AdminPage() {
  return <AdminPageView />;
}
