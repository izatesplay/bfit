import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { mutateDb, readDb } from '@/lib/store';
import {
  checkRateLimit,
  getBearerPayload,
  getClientIp,
  hashPassword,
  isValidEmail,
  isValidIranPhone,
  normalizeIranPhone,
  sanitizeSingleLine,
  signSessionToken,
  verifyPassword,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const payload = getBearerPayload(req);
  if (!payload || payload.role !== 'customer') {
    return NextResponse.json({ error: 'لطفاً ابتدا وارد حساب خود شوید.' }, { status: 401 });
  }

  const db = await readDb();
  const user = db.users.find((u) => u.id === payload.sub && u.role === 'customer');
  if (!user || !user.active) {
    return NextResponse.json({ error: 'حساب کاربری یافت نشد یا غیرفعال است.' }, { status: 401 });
  }

  // Strictly scope booking history to bookings created while signed into this exact account
  // so registering with another customer's phone or email cannot expose their guest bookings.
  const bookings = db.bookings.filter((b) => b.userId === user.id);

  return NextResponse.json(
    {
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
      },
      bookings,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = (await req.json()) as Record<string, unknown>;
    const action = sanitizeSingleLine(body.action, 20);

    if (action === 'register') {
      const rl = checkRateLimit(`customer_register:${ip}`, 8, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'تعداد تلاش‌ها زیاد است. لطفاً کمی بعد دوباره امتحان کنید.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
        );
      }

      const name = sanitizeSingleLine(body.name, 100);
      const rawPhone = sanitizeSingleLine(body.phone, 32);
      const email = sanitizeSingleLine(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      if (!name || name.length < 2) {
        return NextResponse.json({ error: 'نام کامل خود را وارد کنید.' }, { status: 400 });
      }
      if (!isValidIranPhone(rawPhone)) {
        return NextResponse.json({ error: 'شماره موبایل معتبر نیست.' }, { status: 400 });
      }
      const phone = normalizeIranPhone(rawPhone);
      if (email && !isValidEmail(email)) {
        return NextResponse.json({ error: 'ایمیل معتبر نیست.' }, { status: 400 });
      }
      if (password.length < 6 || password.length > 128) {
        return NextResponse.json({ error: 'رمز عبور باید بین ۶ تا ۱۲۸ کاراکتر باشد.' }, { status: 400 });
      }

      const result = await mutateDb((db) => {
        const existingAuth = db.users.find(
          (u) =>
            (u.passwordHash || u.role === 'admin') &&
            (u.phone === phone || (email && u.email && u.email.toLowerCase() === email))
        );
        if (existingAuth) {
          return { error: 'این شماره موبایل یا ایمیل قبلاً ثبت شده است.', status: 409 as const };
        }

        const { hash, salt } = hashPassword(password);
        const user = {
          id: `usr-${crypto.randomBytes(6).toString('hex')}`,
          name,
          phone,
          email,
          role: 'customer' as const,
          active: true,
          createdAt: new Date().toISOString(),
          passwordHash: hash,
          salt,
        };
        db.users.unshift(user);
        return { user, status: 201 as const };
      });

      if ('error' in result) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }

      const token = signSessionToken({
        sub: result.user.id,
        role: 'customer',
        name: result.user.name,
      });

      return NextResponse.json(
        {
          token,
          user: {
            id: result.user.id,
            name: result.user.name,
            phone: result.user.phone,
            email: result.user.email,
            role: result.user.role,
            active: result.user.active,
            createdAt: result.user.createdAt,
          },
        },
        { status: result.status, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (action === 'login') {
      const rl = checkRateLimit(`customer_login:${ip}`, 15, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'تعداد تلاش‌های ورود زیاد است. لطفاً کمی بعد دوباره امتحان کنید.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
        );
      }

      const identifier = sanitizeSingleLine(body.identifier, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      if (!identifier || !password) {
        return NextResponse.json({ error: 'شماره موبایل/ایمیل و رمز عبور الزامی است.' }, { status: 400 });
      }

      const db = await readDb();
      const normalizedPhone = isValidIranPhone(identifier) ? normalizeIranPhone(identifier) : '';
      const user = db.users.find(
        (u) =>
          u.role === 'customer' &&
          Boolean(u.passwordHash && u.salt) &&
          ((normalizedPhone && u.phone === normalizedPhone) ||
            (u.email && u.email.toLowerCase() === identifier))
      );

      if (!user || !user.passwordHash || !user.salt || !verifyPassword(password, user.passwordHash, user.salt)) {
        return NextResponse.json(
          { error: 'شماره موبایل/ایمیل یا رمز عبور اشتباه است.' },
          { status: 401 }
        );
      }
      if (!user.active) {
        return NextResponse.json({ error: 'حساب کاربری شما توسط مدیریت غیرفعال شده است.' }, { status: 403 });
      }

      const token = signSessionToken({
        sub: user.id,
        role: 'customer',
        name: user.name,
      });

      return NextResponse.json(
        {
          token,
          user: {
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email,
            role: user.role,
            active: user.active,
            createdAt: user.createdAt,
          },
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/auth/customer error:', err);
    return NextResponse.json({ error: 'خطا در احراز هویت.' }, { status: 500 });
  }
}
