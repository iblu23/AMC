'use client';

import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';

interface ProcedureSearchBarProps {
    value: string;
    onChange: (value: string) => void;
    id?: string;
    label?: string;
    placeholder?: string;
    className?: string;
}

export default function ProcedureSearchBar({
    value,
    onChange,
    id = 'procedure-search',
    label,
    placeholder,
    className = '',
}: ProcedureSearchBarProps) {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);

    const resolvedLabel = label ?? t('pricing.searchLabel', 'Search procedures');
    const resolvedPlaceholder = placeholder ?? t('pricing.searchPlaceholder', 'Type to filter...');

    return (
        <div className={`relative min-w-0 ${className}`}>
            <label
                htmlFor={id}
                className="block text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/55 mb-1.5"
            >
                {resolvedLabel}
            </label>
            <div className="group/search relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40 transition-colors duration-200 group-focus-within/search:text-primary/60" />
                <input
                    ref={inputRef}
                    id={id}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={resolvedPlaceholder}
                    className="w-full rounded-xl border border-white/30 bg-white/40 backdrop-blur-xl pl-10 pr-9 py-2.5 text-sm text-foreground/90 placeholder:text-foreground/35 outline-none transition-all duration-300 focus:border-primary/30 focus:bg-white/55 focus:ring-1 focus:ring-primary/15 focus:shadow-[0_0_20px_-6px_rgba(139,92,246,0.1)] hover:bg-white/50"
                    autoComplete="off"
                />
                {value.length > 0 && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            inputRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-foreground/40 hover:text-foreground/70 hover:bg-white/30 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        aria-label={t('pricing.clearSearch', 'Clear search')}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
        </div>
    );
}
