import type { Metadata } from 'next';
import MagazinePageView from '@/components/pages/MagazinePageView';

export const metadata: Metadata = {
  title: 'مجله و اخبار گیمینگ | bfit club',
  description: 'آخرین اخبار تورنمنت‌ها، آموزش‌های حرفه‌ای و رویدادهای باشگاه bfit club',
};

export default function MagazinePage() {
  return <MagazinePageView />;
}
