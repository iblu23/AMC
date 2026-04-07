'use client';

import React from 'react';
import './SectionHeader.module.css';

export interface SectionHeaderProps {
  variant?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Step 5 skeleton for SectionHeader.
 *
 * States:
 * - default
 * - hover
 * - focus-visible
 * - active
 * - disabled
 * - loading
 * - error
 *
 * Accessibility checklist:
 * - role/aria attributes applied by component semantics
 * - keyboard interactions supported (component-specific)
 * - focus-visible ring must remain tokenized and visible
 *
 * i18n/RTL:
 * - externalize visible strings
 * - avoid directional assumptions in layout rules
 *
 * Performance:
 * - memoize expensive derived state
 * - avoid re-creating handlers in large lists
 */
export function SectionHeader({
  variant = 'default',
  disabled = false,
  loading = false,
  error,
  className,
  children,
}: SectionHeaderProps) {
  return (
    <div
      className={[
        'SectionHeader',
        'SectionHeader--' + variant,
        disabled ? 'SectionHeader--disabled' : '',
        loading ? 'SectionHeader--loading' : '',
        error ? 'SectionHeader--error' : '',
        className || '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-disabled={disabled || undefined}
      data-state={loading ? 'loading' : error ? 'error' : 'ready'}
    >
      {children}
    </div>
  );
}

export default SectionHeader;
