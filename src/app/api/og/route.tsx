import React from 'react';
import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

export const runtime = 'edge';

const BRAND_PURPLE = '#6f4d7c';
const BRAND_BEIGE = '#f5ede0';
const BRAND_DARK = '#2a1e2e';
const ACCENT_GOLD = '#c9a96e';

const SITE_URL =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? 'https://artmedicalcenter.com';

const LOCALE_LABELS: Record<string, string> = {
    pl: 'Art Medical Center – Szczecin',
    en: 'Art Medical Center – Szczecin, Poland',
    de: 'Art Medical Center – Stettin, Polen',
};

const TYPE_LABELS: Record<string, Record<string, string>> = {
    procedure: { pl: 'Zabieg', en: 'Procedure', de: 'Eingriff' },
    news: { pl: 'Aktualność', en: 'Article', de: 'Beitrag' },
    page: { pl: '', en: '', de: '' },
};

function truncate(text: string, max: number): string {
    return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export async function GET(req: NextRequest): Promise<ImageResponse | Response> {
    const { searchParams } = new URL(req.url);

    const type = (searchParams.get('type') ?? 'page') as 'procedure' | 'news' | 'page';
    const locale = searchParams.get('locale') ?? 'pl';
    const title = truncate(searchParams.get('title') ?? 'Art Medical Center', 72);
    const subtitle = searchParams.get('subtitle')
        ? truncate(searchParams.get('subtitle')!, 120)
        : null;

    const brandLine = LOCALE_LABELS[locale] ?? LOCALE_LABELS['pl'];
    const typeLabel = TYPE_LABELS[type]?.[locale] ?? '';
    const logoUrl = `${SITE_URL}/icon-192x192.png`;

    return new ImageResponse(
        (
            <div
                style={{
                    width: '1200px',
                    height: '630px',
                    display: 'flex',
                    flexDirection: 'column',
                    background: `linear-gradient(135deg, ${BRAND_DARK} 0%, ${BRAND_PURPLE} 60%, #9a6baa 100%)`,
                    fontFamily: 'system-ui, sans-serif',
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                {/* Background decorative circles */}
                <div
                    style={{
                        position: 'absolute',
                        top: '-120px',
                        right: '-120px',
                        width: '480px',
                        height: '480px',
                        borderRadius: '50%',
                        background: 'rgba(201,169,110,0.12)',
                        display: 'flex',
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        bottom: '-80px',
                        left: '-80px',
                        width: '320px',
                        height: '320px',
                        borderRadius: '50%',
                        background: 'rgba(245,237,224,0.06)',
                        display: 'flex',
                    }}
                />

                {/* Gold top border */}
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '4px',
                        background: `linear-gradient(90deg, ${ACCENT_GOLD}, transparent)`,
                        display: 'flex',
                    }}
                />

                {/* Content */}
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '56px 72px',
                        height: '100%',
                        justifyContent: 'space-between',
                    }}
                >
                    {/* Header row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={logoUrl}
                            width={52}
                            height={52}
                            alt=""
                            style={{ borderRadius: '8px', opacity: 0.92 }}
                        />
                        <span
                            style={{
                                color: BRAND_BEIGE,
                                fontSize: '18px',
                                fontWeight: 500,
                                opacity: 0.85,
                                letterSpacing: '0.03em',
                            }}
                        >
                            {brandLine}
                        </span>
                        {typeLabel ? (
                            <span
                                style={{
                                    marginLeft: 'auto',
                                    background: 'rgba(201,169,110,0.25)',
                                    border: `1px solid ${ACCENT_GOLD}`,
                                    borderRadius: '6px',
                                    padding: '4px 14px',
                                    color: ACCENT_GOLD,
                                    fontSize: '15px',
                                    fontWeight: 600,
                                    letterSpacing: '0.06em',
                                    textTransform: 'uppercase',
                                }}
                            >
                                {typeLabel}
                            </span>
                        ) : null}
                    </div>

                    {/* Main title */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '20px',
                        }}
                    >
                        <h1
                            style={{
                                color: BRAND_BEIGE,
                                fontSize: title.length > 48 ? '40px' : '52px',
                                fontWeight: 700,
                                lineHeight: 1.18,
                                margin: 0,
                                letterSpacing: '-0.01em',
                            }}
                        >
                            {title}
                        </h1>
                        {subtitle ? (
                            <p
                                style={{
                                    color: 'rgba(245,237,224,0.72)',
                                    fontSize: '22px',
                                    fontWeight: 400,
                                    lineHeight: 1.45,
                                    margin: 0,
                                }}
                            >
                                {subtitle}
                            </p>
                        ) : null}
                    </div>

                    {/* Footer */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}
                    >
                        <span
                            style={{
                                color: ACCENT_GOLD,
                                fontSize: '15px',
                                fontWeight: 500,
                                letterSpacing: '0.04em',
                            }}
                        >
                            artmedicalcenter.com
                        </span>
                        <span
                            style={{
                                color: 'rgba(245,237,224,0.45)',
                                fontSize: '13px',
                            }}
                        >
                            Chirurgia Plastyczna · Medycyna Estetyczna
                        </span>
                    </div>
                </div>
            </div>
        ),
        {
            width: 1200,
            height: 630,
            headers: {
                'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
            },
        }
    );
}
