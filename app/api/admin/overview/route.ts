import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_EFFECTS_3D, readDb } from '@/lib/store';
import { requireAdmin } from '@/lib/security';
import { getMysqlConfigSummary } from '@/lib/mysql';
import {
  SMS_PROVIDER_IDS,
  getActiveSmsProvider,
  maskSecretValue,
  resolveSmsProviderConfig,
  resolveSmtpConfig,
} from '@/lib/notifications';
import type { SmsProviderId } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' }, { status: 401 });
  }

  const db = await readDb();
  const merchantRaw = process.env.ZARINPAL_MERCHANT_ID?.trim() || db.paymentGateway.merchantId || '';
  const merchantPreview = maskSecretValue(merchantRaw);

  const activeSmsProvider = getActiveSmsProvider(db.gameMaster);
  const rawFallback = db.gameMaster.smsFallbackProvider;
  const fallbackSmsProvider: SmsProviderId | '' =
    rawFallback && SMS_PROVIDER_IDS.includes(rawFallback) && rawFallback !== activeSmsProvider
      ? rawFallback
      : '';

  const kavenegarCfg = resolveSmsProviderConfig('kavenegar', db.gameMaster);
  const melipayamakCfg = resolveSmsProviderConfig('melipayamak', db.gameMaster);
  const smsirCfg = resolveSmsProviderConfig('smsir', db.gameMaster);
  const farazsmsCfg = resolveSmsProviderConfig('farazsms', db.gameMaster);
  const customCfg = resolveSmsProviderConfig('custom', db.gameMaster);
  const activeSmsCfg = resolveSmsProviderConfig(activeSmsProvider, db.gameMaster);
  const fallbackSmsCfg = fallbackSmsProvider
    ? resolveSmsProviderConfig(fallbackSmsProvider, db.gameMaster)
    : null;
  const smtpCfg = resolveSmtpConfig(db.gameMaster);

  return NextResponse.json(
    {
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
        smsSender: kavenegarCfg.sender,
        smsProvider: activeSmsProvider,
        smsFallbackProvider: fallbackSmsProvider,
        smsProviders: {
          kavenegar: {
            configured: kavenegarCfg.configured,
            source: kavenegarCfg.source,
            secretPreview: kavenegarCfg.secretPreview,
            sender: kavenegarCfg.sender,
          },
          melipayamak: {
            configured: melipayamakCfg.configured,
            source: melipayamakCfg.source,
            secretPreview: melipayamakCfg.secretPreview,
            username: melipayamakCfg.username,
            sender: melipayamakCfg.sender,
          },
          smsir: {
            configured: smsirCfg.configured,
            source: smsirCfg.source,
            secretPreview: smsirCfg.secretPreview,
            lineNumber: smsirCfg.sender,
          },
          farazsms: {
            configured: farazsmsCfg.configured,
            source: farazsmsCfg.source,
            secretPreview: farazsmsCfg.secretPreview,
            sender: farazsmsCfg.sender,
          },
          custom: {
            configured: customCfg.configured,
            source: customCfg.source,
            secretPreview: customCfg.secretPreview,
            endpoint: customCfg.endpoint,
            sender: customCfg.sender,
          },
        },
        kavenegarKeyConfigured: kavenegarCfg.configured,
        kavenegarKeyPreview: kavenegarCfg.secretPreview,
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
        sms: activeSmsCfg.configured,
        smsFallback: Boolean(fallbackSmsCfg?.configured),
        kavenegar: kavenegarCfg.configured,
        smtp: smtpCfg.configured,
        zarinpal: Boolean(merchantRaw),
        adminEnvOverride: Boolean(process.env.ADMIN_PASSCODE),
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
