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
    clearSearchAriaLabel?: string;
    className?: string;
    fontFamily?: string;
}

export default function ProcedureSearchBar({
    value,
    onChange,
    id = 'procedure-search',
    label,
    placeholder,
    clearSearchAriaLabel,
    className = '',
    fontFamily = 'var(--font-jetbrains-mono), var(--font-body), serif',
}: ProcedureSearchBarProps) {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);

    const resolvedLabel = label ?? t('pricing.searchLabel', 'Search procedures');
    const resolvedPlaceholder = placeholder ?? t('pricing.searchPlaceholder', 'Type to filter...');
    const resolvedClearAriaLabel = clearSearchAriaLabel ?? t('pricing.clearSearch', 'Clear search');

    return (
        <div className={`relative min-w-0 ${className}`}>
            <label
                htmlFor={id}
                className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877] mb-1.5"
                style={{ fontFamily }}
            >
                {resolvedLabel}
            </label>
            <div className="group/search relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AE919D] transition-colors duration-200 group-focus-within/search:text-[#775262]" />
                <input
                    ref={inputRef}
                    id={id}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={resolvedPlaceholder}
                    className="w-full rounded-xl border border-[rgba(174,145,157,0.2)] bg-white/40 backdrop-blur-xl pl-10 pr-9 py-2.5 text-[14px] text-[#3F212E] placeholder:text-[#AE919D] outline-none transition-all duration-300 focus:border-[rgba(119,82,98,0.3)] focus:bg-white/55 focus:ring-1 focus:ring-[rgba(119,82,98,0.15)] focus:shadow-[0_0_20px_-6px_rgba(119,82,98,0.08)] hover:bg-white/50"
                    style={{ fontFamily }}
                    autoComplete="off"
                />
                {value.length > 0 && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            inputRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#AE919D] hover:text-[#775262] hover:bg-[rgba(174,145,157,0.12)] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                        aria-label={resolvedClearAriaLabel}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
        </div>
    );
}
