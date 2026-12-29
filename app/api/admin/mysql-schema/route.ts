import fs from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز.' }, { status: 401 });
  }

  try {
    const schemaPath = path.resolve(process.cwd(), 'database', 'mysql-schema.sql');
    const sql = await fs.readFile(schemaPath, 'utf8');
    return new NextResponse(sql, {
      status: 200,
      headers: {
        'Content-Type': 'application/sql; charset=utf-8',
        'Content-Disposition': 'attachment; filename="bfit-club-mysql-schema.sql"',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'فایل اسکیمای MySQL یافت نشد.' }, { status: 404 });
  }
}
