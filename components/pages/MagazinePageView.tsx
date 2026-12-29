'use client';

import React, { useMemo, useState } from 'react';
import type { Article } from '@/lib/types';
import { toPersianDigits } from '@/lib/jalali';
import { useBfitSite } from '../BfitSiteProvider';
import TiltCard3D from '../TiltCard3D';
import ArticleModal from '../ArticleModal';

export default function MagazinePageView() {
  const { state, activeTheme, activeEffects3D, accent, sectionBg } = useBfitSite();
  const [articleFilter, setArticleFilter] = useState<'all' | Article['category']>('all');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);

  const filteredArticles = useMemo(
    () =>
      articleFilter === 'all'
        ? state.articles
        : state.articles.filter((a) => a.category === articleFilter),
    [state.articles, articleFilter]
  );

  return (
    <section
      className="min-h-[65vh] py-12 sm:py-16"
      style={{ backgroundColor: sectionBg(activeTheme.magazineBg, 0.74) }}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">مجله و اخبار گیمینگ</h1>
            <p className="mt-2 text-sm text-slate-400">
              آخرین اخبار تورنمنت‌ها، آموزش‌های تخصصی و رویدادهای باشگاه{' '}
              <bdi dir="ltr">bfit club</bdi>
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-1">
            {(['all', 'تورنمنت', 'اخبار', 'بررسی بازی', 'آموزش'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setArticleFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  articleFilter === cat
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat === 'all' ? 'همه مطالب' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((art, index) => (
            <TiltCard3D
              key={art.id}
              enabled={activeEffects3D.magazineCards3D}
              maxTilt={5}
              glowColor={`${accent}20`}
              onClick={() => setActiveArticle(art)}
              className={`cursor-pointer rounded-2xl border border-slate-800/80 bg-slate-950/65 ${
                index === 0 ? 'md:col-span-2 lg:col-span-2' : ''
              }`}
            >
              <div className={`relative w-full overflow-hidden bg-slate-900 ${index === 0 ? 'h-64' : 'h-48'}`}>
                <img
                  src={art.image}
                  alt={art.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-transparent" />
              </div>
              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span style={{ color: accent }}>{art.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{art.jalaliDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{toPersianDigits(art.readTimeMinutes)} دقیقه مطالعه</span>
                </div>
                <h2 className="mt-2.5 text-lg font-semibold leading-snug text-white">
                  {art.title}
                </h2>
                <p className="mt-2 text-sm leading-7 text-slate-400">{art.summary}</p>
              </div>
            </TiltCard3D>
          ))}
        </div>
      </div>

      <ArticleModal article={activeArticle} onClose={() => setActiveArticle(null)} />
    </section>
  );
}
