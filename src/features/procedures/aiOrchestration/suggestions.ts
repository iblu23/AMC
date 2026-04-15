import { generateSeoSlug } from '@/lib/procedureSeo';
import type { ProcedureOrchestrationLocale, TypingSuggestion } from './types';

export interface SuggestionContext {
    locale: ProcedureOrchestrationLocale;
    /** full | conservative — conservative drops slash commands and caps keyword count */
    mode: 'full' | 'conservative';
    /** Optional category for contextual hints */
    category?: string;
}

const SLASH_COMMANDS: Array<{ cmd: string; label: string; insert: string }> = [
    { cmd: '/seo', label: 'SEO workflow', insert: '' },
    { cmd: '/faq', label: 'FAQ workflow', insert: '' },
    { cmd: '/safe', label: 'Safe language checklist', insert: '' },
];

/**
 * Local, deterministic suggestions (target under 150 ms). No network calls.
 */
export function getProcedureTypingSuggestions(
    field: 'procedure_name' | 'h1' | 'seo_title' | 'seo_description',
    value: string,
    ctx: SuggestionContext
): TypingSuggestion[] {
    const raw = value.trim();
    const slug = generateSeoSlug(raw).slice(0, 72);
    const words = raw
        .toLowerCase()
        .split(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ0-9]+/)
        .filter((w) => w.length >= 4)
        .slice(0, ctx.mode === 'conservative' ? 4 : 10);

    const uniq = [...new Set(words)];

    const suggestions: TypingSuggestion[] = [];

    if (field === 'procedure_name' || field === 'h1') {
        if (slug.length >= 3) {
            suggestions.push({
                id: 'slug-preview',
                label: 'URL slug (preview)',
                value: slug,
                kind: 'slug',
            });
        }
    }

    for (let i = 0; i < uniq.length; i++) {
        suggestions.push({
            id: `kw-${i}`,
            label: `Keyword: ${uniq[i]}`,
            value: uniq[i],
            kind: 'keyword',
        });
    }

    if (ctx.mode === 'full' && raw.startsWith('/')) {
        const prefix = raw.split(/\s/)[0]?.toLowerCase() ?? '';
        for (const sc of SLASH_COMMANDS) {
            if (sc.cmd.startsWith(prefix) || prefix === '/') {
                suggestions.push({
                    id: `slash-${sc.cmd}`,
                    label: sc.label,
                    value: sc.insert,
                    kind: 'command',
                });
            }
        }
    }

    if (ctx.locale === 'pl' && (field === 'seo_description' || field === 'seo_title')) {
        suggestions.push({
            id: 'hint-consult',
            label: 'Bezpieczna formuła: konsultacja kwalifikacyjna',
            value: 'Konsultacja kwalifikacyjna pozwala dopasować plan leczenia do indywidualnych potrzeb.',
            kind: 'hint',
        });
    }

    return suggestions.slice(0, ctx.mode === 'conservative' ? 6 : 12);
}
