'use client';

import React from 'react';
import { X, Clock } from 'lucide-react';
import type { Article } from '@/lib/types';
import { toPersianDigits } from '@/lib/jalali';

interface ArticleModalProps {
  article: Article | null;
  onClose: () => void;
}

export default function ArticleModal({ article, onClose }: ArticleModalProps) {
  if (!article) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <article className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#0d1526] shadow-2xl">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
          <img
            src={article.image}
            alt={article.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1526] via-[#0d1526]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن مقاله"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/50 text-white backdrop-blur hover:bg-black/75"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-sky-300">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.jalaliDate}</span>
            <span aria-hidden="true">·</span>
            <span>{article.author}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {toPersianDigits(article.readTimeMinutes)} دقیقه مطالعه
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-bold leading-snug text-white">{article.title}</h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{article.summary}</p>
          <div className="my-5 h-px bg-slate-800" />
          <div className="space-y-4 whitespace-pre-line text-sm leading-8 text-slate-200">
            {article.content}
          </div>
        </div>
      </article>
    </div>
  );
}
