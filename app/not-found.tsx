import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="flex min-h-[65vh] flex-col items-center justify-center px-5 py-20 text-center">
      <div className="font-[family-name:var(--font-outfit)] text-6xl font-bold text-sky-400">
        404
      </div>
      <h1 className="mt-4 text-2xl font-bold text-white">صفحه مورد نظر پیدا نشد</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
        آدرسی که وارد کرده‌اید وجود ندارد یا جابه‌جا شده است. می‌توانید به صفحه اصلی یا بخش رزرو
        برگردید.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90"
        >
          بازگشت به صفحه اصلی
        </Link>
        <Link
          href="/booking"
          className="rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white"
        >
          ظرفیت و رزرو
        </Link>
      </div>
    </section>
  );
}
