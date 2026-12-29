import { NextRequest, NextResponse } from 'next/server';
import { mutateDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const authority = searchParams.get('Authority') || '';
  const status = searchParams.get('Status') || '';
  const bookingId = searchParams.get('bookingId') || '';

  if (
    status !== 'OK' ||
    !/^[A-Za-z0-9._-]{8,128}$/.test(authority) ||
    !/^[A-Za-z0-9_-]{3,64}$/.test(bookingId)
  ) {
    return NextResponse.redirect(new URL('/?payment=cancelled', req.url));
  }

  let verified = false;
  try {
    verified = await mutateDb(async (db) => {
      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.paymentAuthority === authority
      );
      if (!booking) return false;

      const groupBookings = db.bookings.filter(
        (b) => b.trackingCode === booking.trackingCode && b.paymentAuthority === authority
      );
      if (groupBookings.every((b) => b.paymentStatus === 'paid')) {
        return true;
      }

      const merchantId =
        process.env.ZARINPAL_MERCHANT_ID?.trim() || db.paymentGateway.merchantId.trim();
      if (!merchantId) return false;

      const groupTotalPrice = groupBookings.reduce((sum, b) => sum + b.totalPrice, 0);
      const depositAmountToman = Math.round(
        groupTotalPrice * (db.paymentGateway.depositPercent / 100)
      );
      const baseHost = db.paymentGateway.sandbox
        ? 'https://sandbox.zarinpal.com'
        : 'https://payment.zarinpal.com';

      const zpRes = await fetch(`${baseHost}/pg/v4/payment/verify.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: depositAmountToman * 10,
          authority,
        }),
      });

      const zpData = (await zpRes.json()) as { data?: { code?: number } };
      if (zpData.data?.code === 100 || zpData.data?.code === 101) {
        groupBookings.forEach((b) => {
          b.paymentStatus = 'paid';
          b.status = 'confirmed';
        });
        return true;
      }
      return false;
    });
  } catch (err) {
    console.error('GET /api/payments/zarinpal/verify error:', err);
    verified = false;
  }

  return NextResponse.redirect(
    new URL(verified ? '/?payment=success' : '/?payment=failed', req.url)
  );
}
