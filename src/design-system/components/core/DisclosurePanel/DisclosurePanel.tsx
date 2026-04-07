'use client';

import React from 'react';
import './DisclosurePanel.module.css';

export interface DisclosurePanelProps {
  variant?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Step 5 skeleton for DisclosurePanel.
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
export function DisclosurePanel({
  variant = 'default',
  disabled = false,
  loading = false,
  error,
  className,
  children,
}: DisclosurePanelProps) {
  return (
    <div
      className={[
        'DisclosurePanel',
        'DisclosurePanel--' + variant,
        disabled ? 'DisclosurePanel--disabled' : '',
        loading ? 'DisclosurePanel--loading' : '',
        error ? 'DisclosurePanel--error' : '',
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

export default DisclosurePanel;
