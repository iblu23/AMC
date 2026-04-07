'use client';

/**
 * @file src/features/_TEMPLATE/components/_TEMPLATECard.tsx
 * @description Canonical component template for a feature card.
 *
 * Design-system imports come from `@/design-system`.
 * Feature types come from `../types`.
 * Never import from another feature's internals.
 *
 * i18n: all user-facing strings sourced via `useTranslations()`.
 *       The namespace must be declared in `messages/{locale}.json`.
 */

import { useTranslations } from 'next-intl';
import { GlassPanel, Button, ScrollReveal } from '@/design-system';
import type { _TEMPLATEItem } from '../types';

// ─── Props ────────────────────────────────────────────────────────────────────

interface _TEMPLATECardProps {
    item: _TEMPLATEItem;
    /** Stagger index for ScrollReveal entrance sequencing. */
    index?: number;
    /** Called when the CTA is activated. */
    onAction?: (id: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * @i18n namespace: `_TEMPLATE` (update when renaming the feature)
 */
export function TEMPLATECard({ item, index = 0, onAction }: _TEMPLATECardProps) {
    const t = useTranslations('_TEMPLATE');

    return (
        <ScrollReveal custom={index}>
            <GlassPanel
                elevation="raised"
                role="article"
                aria-label={item.slug}
                data-testid={`_template-card-${item.id}`}
            >
                <h3 className="text-[var(--brand-plum-deep)] font-semibold">{item.slug}</h3>
                <Button
                    variant="primary"
                    size="md"
                    onClick={() => onAction?.(item.id)}
                    aria-label={t('cta.aria', { slug: item.slug })}
                >
                    {t('cta.label')}
                </Button>
            </GlassPanel>
        </ScrollReveal>
    );
}

// Backward-compatible template alias for consumers that copy this file verbatim.
export { TEMPLATECard as _TEMPLATECard };
