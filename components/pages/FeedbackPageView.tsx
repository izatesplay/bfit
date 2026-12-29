'use client';

import React, { useState } from 'react';
import { Send, Star, CheckCircle2, AlertCircle } from 'lucide-react';
import type { FeedbackType } from '@/lib/types';
import { useBfitSite } from '../BfitSiteProvider';

export default function FeedbackPageView() {
  const { activeTheme, accent, sectionBg } = useBfitSite();
  const [fbName, setFbName] = useState('');
  const [fbContact, setFbContact] = useState('');
  const [fbType, setFbType] = useState<FeedbackType>('suggestion');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [fbBusy, setFbBusy] = useState(false);
  const [fbNotice, setFbNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbBusy(true);
    setFbNotice(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fbName,
          contact: fbContact,
          type: fbType,
          rating: fbRating,
          message: fbMessage,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFbNotice({ type: 'err', text: data.error || 'خطا در ثبت پیام.' });
        return;
      }
      setFbNotice({
        type: 'ok',
        text: 'ممنون از شما! پیامتان با موفقیت ثبت شد و برای مدیریت bfit club ارسال گردید.',
      });
      setFbName('');
      setFbContact('');
      setFbMessage('');
      setFbRating(5);
    } catch {
      setFbNotice({ type: 'err', text: 'خطا در ارتباط با سرور.' });
    } finally {
      setFbBusy(false);
    }
  };

  return (
    <section
      className="min-h-[65vh] py-12 sm:py-16"
      style={{ backgroundColor: sectionBg(activeTheme.feedbackBg, 0.74) }}
    >
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">انتقادات و پیشنهادات</h1>
          <p className="mt-2 text-sm text-slate-400">
            نظر شما، گزارش کیفیت سیستم یا پیشنهاد برگزاری تورنمنت مستقیماً در صندوق مدیریت{' '}
            <bdi dir="ltr">bfit club</bdi> ثبت می‌شود.
          </p>
        </div>

        <form
          onSubmit={handleFeedbackSubmit}
          className="mt-8 space-y-4 rounded-2xl border border-slate-800 bg-slate-950/65 p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">نام شما *</label>
              <input
                type="text"
                required
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                placeholder="نام و نام خانوادگی"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">شماره تماس یا ایمیل</label>
              <input
                type="text"
                dir="ltr"
                value={fbContact}
                onChange={(e) => setFbContact(e.target.value)}
                placeholder="0912... / email"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-left text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">موضوع پیام</label>
              <select
                value={fbType}
                onChange={(e) => setFbType(e.target.value as FeedbackType)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="suggestion">پیشنهاد</option>
                <option value="criticism">انتقاد</option>
                <option value="hardware">گزارش وضعیت سیستم / دسته</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">امتیاز تجربه شما</label>
              <div className="flex h-[42px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFbRating(star)}
                    aria-label={`امتیاز ${star}`}
                    className="p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= fbRating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">متن پیام *</label>
            <textarea
              required
              rows={5}
              value={fbMessage}
              onChange={(e) => setFbMessage(e.target.value)}
              placeholder="پیشنهاد، انتقاد یا درخواست خود را بنویسید..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          {fbNotice && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                fbNotice.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
              }`}
            >
              {fbNotice.type === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{fbNotice.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={fbBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            <Send className="h-4 w-4" />
            {fbBusy ? 'در حال ارسال...' : 'ارسال پیام به مدیریت'}
          </button>
        </form>
      </div>
    </section>
  );
}
