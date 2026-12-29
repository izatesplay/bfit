import type { Metadata } from 'next';
import ContactPageView from '@/components/pages/ContactPageView';

export const metadata: Metadata = {
  title: 'تماس با ما | bfit club',
  description: 'آدرس، شماره تماس، ساعات کاری و شبکه‌های اجتماعی گیم‌نت bfit club',
};

export default function ContactPage() {
  return <ContactPageView />;
}
