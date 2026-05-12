'use client';

import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import InfoTooltip from './pricing/InfoTooltip';
import { CloseIcon, SearchIcon } from './pricing/PriceListIcons';

interface ProcedureSearchBarProps {
    value: string;
    onChange: (value: string) => void;
    id?: string;
    label?: string;
    hideLabel?: boolean;
    placeholder?: string;
    clearSearchAriaLabel?: string;
    className?: string;
    fontFamily?: string;
    searchIconClassName?: string;
    infoTooltipContent?: string | null;
    infoTooltipAriaLabel?: string;
}

export default function ProcedureSearchBar({
    value,
    onChange,
    id = 'procedure-search',
    label,
    hideLabel = false,
    placeholder,
    clearSearchAriaLabel,
    className = '',
    fontFamily = 'var(--font-jetbrains-mono), var(--font-body), serif',
    searchIconClassName = 'text-[#AE919D] group-focus-within/search:text-[#775262]',
    infoTooltipContent = null,
    infoTooltipAriaLabel,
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
                className={
                    hideLabel
                        ? 'sr-only'
                        : 'block mb-2 text-[10px] font-bold uppercase tracking-[0.18em]'
                }
                style={
                    hideLabel
                        ? undefined
                        : {
                              fontFamily,
                              color: '#866877',
                              letterSpacing: '0.18em',
                          }
                }
            >
                {resolvedLabel}
            </label>
            <div className="group/search relative">
                <SearchIcon
                    className={`pointer-events-none absolute left-4 top-1/2 z-[2] -translate-y-1/2 h-5 w-5 transition-colors duration-200 ease-in-out ${searchIconClassName}`}
                    aria-hidden
                />
                <input
                    ref={inputRef}
                    id={id}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={resolvedPlaceholder}
                    className="w-full pl-11 pr-20 py-4 text-[14px] outline-none transition-all duration-200 ease-in-out"
                    aria-label={resolvedLabel}
                    style={{
                        fontFamily,
                        color: '#3F212E',
                        background:
                            'linear-gradient(145deg, rgba(255,253,250,0.65) 0%, rgba(245,237,228,0.50) 100%)',
                        backdropFilter: 'blur(12px) saturate(160%)',
                        WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                        border: '1px solid rgba(174,145,157,0.20)',
                        borderRadius: '0.75rem',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 8px -4px rgba(63,33,46,0.06)',
                    }}
                    onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(119,82,98,0.30)';
                        e.currentTarget.style.background =
                            'linear-gradient(145deg, rgba(255,253,250,0.78) 0%, rgba(245,237,228,0.62) 100%)';
                        e.currentTarget.style.boxShadow =
                            'inset 0 1px 0 rgba(255,255,255,0.65), 0 0 0 3px rgba(119,82,98,0.08), 0 4px 16px -6px rgba(63,33,46,0.10)';
                    }}
                    onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(174,145,157,0.20)';
                        e.currentTarget.style.background =
                            'linear-gradient(145deg, rgba(255,253,250,0.65) 0%, rgba(245,237,228,0.50) 100%)';
                        e.currentTarget.style.boxShadow =
                            'inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 8px -4px rgba(63,33,46,0.06)';
                    }}
                    autoComplete="off"
                />
                {/* Placeholder styling override */}
                <style>{`
                    #${id}::placeholder {
                        color: #AE919D;
                        opacity: 1;
                    }
                `}</style>
                {infoTooltipContent && (
                    <span
                        className={`absolute top-1/2 -translate-y-1/2 z-[2] ${value.length > 0 ? 'right-11' : 'right-3'}`}
                    >
                        <InfoTooltip
                            content={infoTooltipContent}
                            ariaLabel={
                                infoTooltipAriaLabel ??
                                t('pricing.searchTooltipAria', 'Search guidance')
                            }
                            align="end"
                            placement="bottom"
                            iconSize={11}
                        />
                    </span>
                )}
                {value.length > 0 && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            inputRef.current?.focus();
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center h-7 w-7 rounded-full transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)]"
                        style={{
                            color: '#AE919D',
                            background: 'transparent',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#775262';
                            e.currentTarget.style.background = 'rgba(174,145,157,0.12)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = '#AE919D';
                            e.currentTarget.style.background = 'transparent';
                        }}
                        aria-label={resolvedClearAriaLabel}
                    >
                        <CloseIcon className="w-3.5 h-3.5" aria-hidden />
                    </button>
                )}
            </div>
        </div>
    );
}
