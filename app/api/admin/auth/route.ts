import { NextRequest, NextResponse } from 'next/server';
import { mutateDb, readDb } from '@/lib/store';
import {
  checkRateLimit,
  getClientIp,
  hashPassword,
  safeEqualString,
  sanitizeSingleLine,
  signSessionToken,
  verifyPassword,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await readDb();
  const envUsername = process.env.ADMIN_USERNAME?.trim() || 'izatesplay';
  const envPasscode = process.env.ADMIN_PASSCODE || '';
  const configuredViaEnv = envPasscode.length > 0;
  const claimed = Boolean(db.adminAuth);

  return NextResponse.json(
    {
      configuredViaEnv,
      claimed,
      needsSetup: !configuredViaEnv && !claimed,
      defaultUsername: envUsername,
      envStatus: {
        kavenegar: Boolean(process.env.KAVENEGAR_API_KEY?.trim()),
        smtp: Boolean(
          process.env.SMTP_HOST?.trim() &&
            process.env.SMTP_USER?.trim() &&
            process.env.SMTP_PASS
        ),
        zarinpal: Boolean(
          process.env.ZARINPAL_MERCHANT_ID?.trim() || db.paymentGateway.merchantId.trim()
        ),
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = (await req.json()) as Record<string, unknown>;
    const action = sanitizeSingleLine(body.action, 20) || 'login';
    const username = sanitizeSingleLine(body.username, 64);
    const password = typeof body.password === 'string' ? body.password : '';

    const envUsername = process.env.ADMIN_USERNAME?.trim() || 'izatesplay';
    const envPasscode = process.env.ADMIN_PASSCODE || '';

    if (action === 'setup') {
      const rl = checkRateLimit(`admin_setup:${ip}`, 5, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'تعداد تلاش‌ها زیاد است. لطفاً کمی بعد دوباره امتحان کنید.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
        );
      }
      if (envPasscode.length > 0) {
        return NextResponse.json(
          { error: 'رمز مدیریت از طریق متغیرهای محیطی سرور تنظیم شده است.' },
          { status: 403 }
        );
      }
      if (!/^[a-zA-Z0-9._-]{3,64}$/.test(username) || password.length < 8 || password.length > 128) {
        return NextResponse.json(
          { error: 'نام کاربری حداقل ۳ کاراکتر انگلیسی/عدد و رمز عبور بین ۸ تا ۱۲۸ کاراکتر باشد.' },
          { status: 400 }
        );
      }

      const setupResult = await mutateDb((db) => {
        if (db.adminAuth) {
          return { error: 'راه‌اندازی اولیه قبلاً انجام شده است؛ لطفاً وارد شوید.', status: 409 as const };
        }
        const { hash, salt } = hashPassword(password);
        db.adminAuth = {
          username,
          passwordHash: hash,
          salt,
          updatedAt: new Date().toISOString(),
        };
        return { username, status: 200 as const };
      });

      if ('error' in setupResult) {
        return NextResponse.json({ error: setupResult.error }, { status: setupResult.status });
      }

      const token = signSessionToken({
        sub: `admin:${setupResult.username}`,
        role: 'admin',
        name: setupResult.username,
      });

      return NextResponse.json(
        { token, username: setupResult.username },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (action === 'login') {
      const rl = checkRateLimit(`admin_login:${ip}`, 10, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'تعداد تلاش‌های ناموفق زیاد است. لطفاً ۱۵ دقیقه دیگر دوباره امتحان کنید.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
        );
      }

      if (!username || !password || password.length > 128) {
        return NextResponse.json(
          { error: 'نام کاربری و رمز عبور الزامی است.' },
          { status: 400 }
        );
      }

      // Configured process.env passcode always takes precedence over claimed fallback hash
      if (envPasscode.length > 0) {
        const userOk = safeEqualString(username, envUsername);
        const passOk = safeEqualString(password, envPasscode);
        if (!userOk || !passOk) {
          return NextResponse.json(
            { error: 'نام کاربری یا رمز عبور اشتباه است.' },
            { status: 401 }
          );
        }
        const token = signSessionToken({
          sub: `admin:${envUsername}`,
          role: 'admin',
          name: envUsername,
        });
        return NextResponse.json(
          { token, username: envUsername },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const db = await readDb();
      if (!db.adminAuth) {
        return NextResponse.json(
          { error: 'ابتدا باید رمز عبور پنل مدیریت را در فرم راه‌اندازی اولیه ثبت کنید.', needsSetup: true },
          { status: 409 }
        );
      }

      const userOk = safeEqualString(username, db.adminAuth.username);
      const passOk = verifyPassword(password, db.adminAuth.passwordHash, db.adminAuth.salt);
      if (!userOk || !passOk) {
        return NextResponse.json(
          { error: 'نام کاربری یا رمز عبور اشتباه است.' },
          { status: 401 }
        );
      }

      const token = signSessionToken({
        sub: `admin:${db.adminAuth.username}`,
        role: 'admin',
        name: db.adminAuth.username,
      });
      return NextResponse.json(
        { token, username: db.adminAuth.username },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json({ error: 'عملیات نامعتبر است.' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/auth error:', err);
    return NextResponse.json({ error: 'خطا در ورود به پنل مدیریت.' }, { status: 500 });
  }
}
