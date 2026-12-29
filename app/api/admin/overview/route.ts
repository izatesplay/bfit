import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_EFFECTS_3D, readDb } from '@/lib/store';
import { requireAdmin } from '@/lib/security';
import { getMysqlConfigSummary } from '@/lib/mysql';

import { resolveKavenegarConfig, resolveSmtpConfig } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' }, { status: 401 });
  }

  const db = await readDb();
  const merchantRaw = process.env.ZARINPAL_MERCHANT_ID?.trim() || db.paymentGateway.merchantId || '';
  const merchantPreview =
    merchantRaw.length > 8
      ? `${merchantRaw.slice(0, 4)}••••${merchantRaw.slice(-4)}`
      : merchantRaw
      ? '••••••'
      : '';

  const kavenegarCfg = resolveKavenegarConfig(db.gameMaster);
  const smtpCfg = resolveSmtpConfig(db.gameMaster);
  const kavenegarPreview =
    kavenegarCfg.apiKey.length > 8
      ? `${kavenegarCfg.apiKey.slice(0, 4)}••••${kavenegarCfg.apiKey.slice(-4)}`
      : kavenegarCfg.apiKey
      ? '••••••'
      : '';

  return NextResponse.json({
    adminUsername: admin.name,
    stations: [...db.stations].sort((a, b) => a.order - b.order),
    bookings: db.bookings,
    schedule: db.schedule,
    theme: db.theme,
    effects3D: { ...DEFAULT_EFFECTS_3D, ...(db.effects3D || {}) },
    gameMaster: {
      name: db.gameMaster.name,
      phone: db.gameMaster.phone,
      email: db.gameMaster.email,
      smsEnabled: db.gameMaster.smsEnabled,
      emailEnabled: db.gameMaster.emailEnabled,
      smsSender: db.gameMaster.smsSender,
      kavenegarKeyConfigured: Boolean(kavenegarCfg.apiKey),
      kavenegarKeyPreview: kavenegarPreview,
      kavenegarSource: kavenegarCfg.source,
      smtpHost: db.gameMaster.smtpHost || process.env.SMTP_HOST?.trim() || '',
      smtpPort: db.gameMaster.smtpPort || Number(process.env.SMTP_PORT || '587') || 587,
      smtpUser: db.gameMaster.smtpUser || process.env.SMTP_USER?.trim() || '',
      smtpFrom: db.gameMaster.smtpFrom || process.env.SMTP_FROM?.trim() || '',
      smtpSecure:
        typeof db.gameMaster.smtpSecure === 'boolean'
          ? db.gameMaster.smtpSecure
          : Number(process.env.SMTP_PORT || '587') === 465,
      smtpPassConfigured: Boolean(smtpCfg.pass),
      smtpSource: smtpCfg.source,
    },
    paymentGateway: {
      enabled: db.paymentGateway.enabled,
      provider: db.paymentGateway.provider,
      sandbox: db.paymentGateway.sandbox,
      merchantIdConfigured: Boolean(merchantRaw),
      merchantIdPreview: merchantPreview,
      callbackUrl: db.paymentGateway.callbackUrl,
      depositPercent: db.paymentGateway.depositPercent,
      baseHourlyPrices: db.paymentGateway.baseHourlyPrices,
    },
    clubInfo: db.clubInfo,
    articles: [...db.articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    feedback: db.feedback,
    users: db.users.map((u) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      role: u.role,
      active: u.active,
      createdAt: u.createdAt,
    })),
    notificationLogs: db.notificationLogs,
    mysqlStatus: getMysqlConfigSummary(),
    envStatus: {
      kavenegar: Boolean(kavenegarCfg.apiKey),
      smtp: smtpCfg.configured,
      zarinpal: Boolean(merchantRaw),
      adminEnvOverride: Boolean(process.env.ADMIN_PASSCODE),
    },
  });
}
