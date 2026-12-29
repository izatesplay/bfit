import type { Metadata } from 'next';
import FeedbackPageView from '@/components/pages/FeedbackPageView';

export const metadata: Metadata = {
  title: 'انتقادات و پیشنهادات | bfit club',
  description: 'ارسال مستقیم نظر، پیشنهاد برگزاری تورنمنت و گزارش وضعیت سیستم‌ها به مدیریت bfit club',
};

export default function FeedbackPage() {
  return <FeedbackPageView />;
}
