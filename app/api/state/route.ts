import { NextResponse } from 'next/server';
import { buildPublicState, readDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await readDb();
    return NextResponse.json(buildPublicState(db));
  } catch (err) {
    console.error('GET /api/state error:', err);
    return NextResponse.json(
      { error: 'خطا در دریافت اطلاعات باشگاه' },
      { status: 500 }
    );
  }
}
