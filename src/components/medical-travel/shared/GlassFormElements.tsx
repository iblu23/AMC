'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface GlassInputProps {
    label: string;
    id: string;
    type?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    helpText?: string;
    icon?: ReactNode;
}

export function GlassInput({
    label,
    id,
    type = 'text',
    value,
    onChange,
    placeholder,
    error,
    required,
    disabled,
    helpText,
    icon,
}: GlassInputProps) {
    return (
        <div className="space-y-1.5">
            <label
                htmlFor={id}
                className="block text-xs font-medium tracking-wider uppercase text-foreground/70"
            >
                {label}
                {required && (
                    <span className="text-[var(--beige-richest-hex,#cea277)] ml-0.5">*</span>
                )}
            </label>
            <div className="relative">
                {icon && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30">
                        {icon}
                    </div>
                )}
                <input
                    id={id}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    className={`
                        w-full rounded-xl px-4 py-3 text-sm text-foreground
                        bg-white/30 dark:bg-white/5 backdrop-blur-sm
                        border transition-all duration-200
                        placeholder:text-foreground/30
                        focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30 focus:border-[var(--beige-richest-hex,#cea277)]/40
                        disabled:opacity-50 disabled:cursor-not-allowed
                        ${icon ? 'pl-10' : ''}
                        ${
                            error
                                ? 'border-red-300 dark:border-red-500/30'
                                : 'border-foreground/10 hover:border-foreground/20'
                        }
                    `}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : helpText ? `${id}-help` : undefined}
                />
            </div>
            {error && (
                <motion.p
                    id={`${id}-error`}
                    className="text-xs text-red-500 dark:text-red-400"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                >
                    {error}
                </motion.p>
            )}
            {helpText && !error && (
                <p id={`${id}-help`} className="text-xs text-foreground/40">
                    {helpText}
                </p>
            )}
        </div>
    );
}

interface GlassSelectProps {
    label: string;
    id: string;
    value: string;
    onChange: (value: string) => void;
    options: Array<{ value: string; label: string }>;
    error?: string;
    required?: boolean;
    placeholder?: string;
}

export function GlassSelect({
    label,
    id,
    value,
    onChange,
    options,
    error,
    required,
    placeholder,
}: GlassSelectProps) {
    return (
        <div className="space-y-1.5">
            <label
                htmlFor={id}
                className="block text-xs font-medium tracking-wider uppercase text-foreground/70"
            >
                {label}
                {required && (
                    <span className="text-[var(--beige-richest-hex,#cea277)] ml-0.5">*</span>
                )}
            </label>
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                required={required}
                className={`
                    w-full rounded-xl px-4 py-3 text-sm text-foreground
                    bg-white/30 dark:bg-white/5 backdrop-blur-sm
                    border transition-all duration-200 appearance-none
                    focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30 focus:border-[var(--beige-richest-hex,#cea277)]/40
                    ${
                        error
                            ? 'border-red-300 dark:border-red-500/30'
                            : 'border-foreground/10 hover:border-foreground/20'
                    }
                `}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
            >
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
            {error && (
                <motion.p
                    id={`${id}-error`}
                    className="text-xs text-red-500 dark:text-red-400"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                >
                    {error}
                </motion.p>
            )}
        </div>
    );
}

interface GlassTextareaProps {
    label: string;
    id: string;
    value: string;
    onChange: (value: string) => void;
    rows?: number;
    placeholder?: string;
    error?: string;
    required?: boolean;
    maxLength?: number;
}

export function GlassTextarea({
    label,
    id,
    value,
    onChange,
    rows = 4,
    placeholder,
    error,
    required,
    maxLength,
}: GlassTextareaProps) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label
                    htmlFor={id}
                    className="block text-xs font-medium tracking-wider uppercase text-foreground/70"
                >
                    {label}
                    {required && (
                        <span className="text-[var(--beige-richest-hex,#cea277)] ml-0.5">*</span>
                    )}
                </label>
                {maxLength && (
                    <span className="text-xs text-foreground/30">
                        {value.length}/{maxLength}
                    </span>
                )}
            </div>
            <textarea
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={rows}
                placeholder={placeholder}
                required={required}
                maxLength={maxLength}
                className={`
                    w-full rounded-xl px-4 py-3 text-sm text-foreground resize-none
                    bg-white/30 dark:bg-white/5 backdrop-blur-sm
                    border transition-all duration-200
                    placeholder:text-foreground/30
                    focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30 focus:border-[var(--beige-richest-hex,#cea277)]/40
                    ${
                        error
                            ? 'border-red-300 dark:border-red-500/30'
                            : 'border-foreground/10 hover:border-foreground/20'
                    }
                `}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
                <motion.p
                    id={`${id}-error`}
                    className="text-xs text-red-500 dark:text-red-400"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                >
                    {error}
                </motion.p>
            )}
        </div>
    );
}

interface GlassCardProps {
    children: ReactNode;
    selected?: boolean;
    onClick?: () => void;
    className?: string;
}

export function GlassCard({ children, selected, onClick, className = '' }: GlassCardProps) {
    return (
        <motion.div
            onClick={onClick}
            className={`
                relative rounded-2xl p-5 cursor-pointer
                bg-white/20 dark:bg-white/5 backdrop-blur-sm
                border transition-all duration-200
                ${
                    selected
                        ? 'border-[var(--beige-richest-hex,#cea277)]/50 shadow-lg shadow-[var(--beige-richest-hex,#cea277)]/5'
                        : 'border-foreground/8 hover:border-foreground/15'
                }
                ${className}
            `}
            whileHover={{ scale: 1.01, y: -2 }}
            whileTap={{ scale: 0.99 }}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            aria-pressed={selected}
        >
            {selected && (
                <motion.div
                    className="absolute inset-0 rounded-2xl pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(206, 162, 119, 0.05) 0%, transparent 50%)',
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                />
            )}
            <div className="relative z-10">{children}</div>
        </motion.div>
    );
}
