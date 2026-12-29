import { NextRequest, NextResponse } from 'next/server';
import { mutateDb } from '@/lib/store';
import { sanitizeText } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const bookingId = sanitizeText(body.bookingId, 64);
    const trackingCode = sanitizeText(body.trackingCode, 32);

    const result = await mutateDb(async (db) => {
      if (!db.paymentGateway.enabled) {
        return {
          error: 'پرداخت آنلاین در حال حاضر غیرفعال است؛ هزینه رزرو به صورت حضوری در باشگاه دریافت می‌شود.',
          status: 400 as const,
        };
      }

      const merchantId =
        process.env.ZARINPAL_MERCHANT_ID?.trim() || db.paymentGateway.merchantId.trim();
      if (!merchantId) {
        return {
          error: 'Merchant ID زرین‌پال تنظیم نشده است.',
          status: 503 as const,
        };
      }

      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.trackingCode === trackingCode
      );
      if (!booking) {
        return { error: 'رزرو مورد نظر یافت نشد.', status: 404 as const };
      }

      const groupBookings = db.bookings.filter((b) => b.trackingCode === booking.trackingCode);
      if (groupBookings.every((b) => b.paymentStatus === 'paid')) {
        return { error: 'هزینه این رزرو قبلاً پرداخت شده است.', status: 409 as const };
      }
      const groupTotalPrice = groupBookings.reduce((sum, b) => sum + b.totalPrice, 0);
      const codesLabel = groupBookings.map((b) => b.stationCode).join('، ');

      const depositAmountToman = Math.round(
        groupTotalPrice * (db.paymentGateway.depositPercent / 100)
      );
      const amountRials = depositAmountToman * 10;
      const baseHost = db.paymentGateway.sandbox
        ? 'https://sandbox.zarinpal.com'
        : 'https://payment.zarinpal.com';
      const callbackUrl =
        process.env.ZARINPAL_CALLBACK_URL?.trim() ||
        db.paymentGateway.callbackUrl.trim() ||
        `${process.env.APP_URL || 'http://localhost:3000'}/api/payments/zarinpal/verify`;

      const zpRes = await fetch(`${baseHost}/pg/v4/payment/request.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountRials,
          callback_url: `${callbackUrl}?bookingId=${encodeURIComponent(booking.id)}`,
          description: `رزرو ${codesLabel} در bfit club — کد ${booking.trackingCode}`,
          metadata: {
            mobile: booking.customerPhone,
            email: booking.customerEmail || undefined,
          },
        }),
      });

      const zpData = (await zpRes.json()) as {
        data?: { code?: number; authority?: string };
        errors?: { message?: string };
      };

      const authority = zpData.data?.authority || '';
      if (zpData.data?.code === 100 && /^[A-Za-z0-9._-]{8,128}$/.test(authority)) {
        groupBookings.forEach((b) => {
          b.paymentAuthority = authority;
        });
        return {
          authority,
          paymentUrl: `${baseHost}/pg/StartPay/${encodeURIComponent(authority)}`,
          status: 200 as const,
        };
      }

      return {
        error: zpData.errors?.message || 'خطا در برقراری ارتباط با درگاه زرین‌پال.',
        status: 502 as const,
      };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error('POST /api/payments/zarinpal/request error:', err);
    return NextResponse.json(
      { error: 'خطا در ایجاد تراکنش درگاه پرداخت.' },
      { status: 500 }
    );
  }
}
