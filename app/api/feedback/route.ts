import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { mutateDb } from '@/lib/store';
import { checkRateLimit, getClientIp, sanitizeSingleLine, sanitizeText } from '@/lib/security';
import type { FeedbackType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_TYPES: FeedbackType[] = ['suggestion', 'criticism', 'hardware'];

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`feedback:${ip}`, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'تعداد پیام‌های ارسالی زیاد است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const name = sanitizeSingleLine(body.name, 100);
    const contact = sanitizeSingleLine(body.contact, 120);
    const message = sanitizeText(body.message, 1500);
    const typeRaw = sanitizeSingleLine(body.type, 24) as FeedbackType;
    const ratingRaw = Number(body.rating ?? 5);

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: 'لطفاً نام خود را وارد کنید.' },
        { status: 400 }
      );
    }

    if (!message || message.length < 5) {
      return NextResponse.json(
        { error: 'لطفاً متن پیام خود را با جزئیات بیشتر بنویسید.' },
        { status: 400 }
      );
    }

    const type: FeedbackType = VALID_TYPES.includes(typeRaw) ? typeRaw : 'suggestion';
    const rating = Number.isFinite(ratingRaw) ? Math.min(5, Math.max(1, Math.round(ratingRaw))) : 5;

    const item = await mutateDb((db) => {
      const created = {
        id: `fb-${crypto.randomBytes(6).toString('hex')}`,
        name,
        contact: contact || 'ثبت نشده',
        type,
        rating,
        message,
        status: 'new' as const,
        createdAt: new Date().toISOString(),
      };
      db.feedback.unshift(created);
      return created;
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST /api/feedback error:', err);
    return NextResponse.json(
      { error: 'خطا در ثبت پیام. لطفاً دوباره تلاش کنید.' },
      { status: 500 }
    );
  }
}
