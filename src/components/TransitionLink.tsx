import React, { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTransitionLink } from '../hooks/useViewTransitions';
import { TransitionType } from '../utils/transitions/pageTransitions';

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;

type NextLinkBaseProps = ComponentPropsWithoutRef<typeof Link>;

interface TransitionLinkProps extends Omit<NextLinkBaseProps, 'href' | 'onClick'> {
    to: string;
    transitionType?: TransitionType;
    showLoader?: boolean;
    loaderText?: string;
    disabled?: boolean;
    /** Skip automatic locale prefix (for external/international paths) */
    skipLocalePrefix?: boolean;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Extract locale prefix from current pathname.
 * Returns e.g. '/pl' if pathname starts with a known locale segment.
 */
function getLocalePrefix(pathname: string): string {
    const segments = pathname.split('/').filter(Boolean);
    const firstSegment = segments[0] ?? '';
    if ((SUPPORTED_LOCALES as readonly string[]).includes(firstSegment)) {
        return `/${firstSegment}`;
    }
    return '';
}

/**
 * Prepend locale prefix to a path if it doesn't already have one.
 * Paths starting with http(s):// or # are left unchanged.
 */
function localizePath(path: string, localePrefix: string): string {
    if (!localePrefix) return path;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('#')) {
        return path;
    }
    // Already has a locale prefix
    for (const loc of SUPPORTED_LOCALES) {
        if (path === `/${loc}` || path.startsWith(`/${loc}/`)) {
            return path;
        }
    }
    return `${localePrefix}${path}`;
}

/**
 * Enhanced Link component with View Transitions API support
 * Provides smooth page transitions with fallbacks
 */
export const TransitionLink = forwardRef<HTMLAnchorElement, TransitionLinkProps>(
    (
        {
            to,
            transitionType,
            showLoader: _showLoader = false,
            loaderText: _loaderText,
            disabled = false,
            skipLocalePrefix = false,
            className = '',
            children,
            replace,
            onClick,
            ...props
        },
        ref
    ) => {
        const pathname = usePathname();
        const localePrefix = useMemo(() => getLocalePrefix(pathname ?? '/'), [pathname]);
        const localizedTo = useMemo(
            () => (skipLocalePrefix ? to : localizePath(to, localePrefix)),
            [to, localePrefix, skipLocalePrefix]
        );

        const linkProps = useTransitionLink(localizedTo, {
            replace,
            transitionType,
        });

        const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
            if (disabled) {
                event.preventDefault();
                return;
            }

            // Call original onClick if provided
            onClick?.(event);

            // If event wasn't prevented by onClick, use transition navigation
            if (!event.defaultPrevented) {
                linkProps.onClick(event);
            }
        };

        const combinedClassName = `
      ${className}
      ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      ${linkProps['data-transitioning'] ? 'pointer-events-none' : ''}
      transition-opacity duration-200
    `.trim();

        return (
            <Link
                ref={ref}
                href={localizedTo}
                className={combinedClassName}
                onClick={handleClick}
                aria-disabled={disabled || linkProps['aria-disabled']}
                data-transitioning={linkProps['data-transitioning']}
                replace={replace}
                /**
                 * Disable Next.js automatic prefetch on TransitionLink.
                 *
                 * TransitionLink is used across the header, footer, and all
                 * navigation areas — dozens of instances per page.  With the
                 * default `prefetch={null}` (viewport-based), every visible
                 * link generates an edge request through the middleware,
                 * amplifying traffic.  Setting `prefetch={false}` ensures
                 * prefetch only happens on hover (still fast for users) and
                 * eliminates the viewport-triggered request storm.
                 */
                prefetch={false}
                {...props}
            >
                {children}
                {linkProps['data-transitioning'] && <span className="sr-only">Navigating...</span>}
            </Link>
        );
    }
);

TransitionLink.displayName = 'TransitionLink';

/**
 * Button-style transition link component
 */
interface TransitionButtonProps extends TransitionLinkProps {
    variant?: 'primary' | 'secondary' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
}

export const TransitionButton = forwardRef<HTMLAnchorElement, TransitionButtonProps>(
    ({ variant = 'primary', size = 'md', className = '', children, ...props }, ref) => {
        const variantClasses = {
            primary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
            secondary:
                'bg-secondary hover:bg-secondary/90 text-secondary-foreground border border-border',
            ghost: 'hover:bg-accent hover:text-accent-foreground',
        };

        const sizeClasses = {
            sm: 'px-3 py-1.5 text-sm',
            md: 'px-4 py-2 text-base',
            lg: 'px-6 py-3 text-lg',
        };

        const buttonClassName = `
      inline-flex items-center justify-center
      rounded-md font-medium
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
      disabled:pointer-events-none disabled:opacity-50
      transition-all duration-200
      ${variantClasses[variant]}
      ${sizeClasses[size]}
      ${className}
    `.trim();

        return (
            <TransitionLink ref={ref} className={buttonClassName} {...props}>
                {children}
            </TransitionLink>
        );
    }
);

TransitionButton.displayName = 'TransitionButton';

/**
 * Navigation link with active state support
 */
interface NavTransitionLinkProps extends TransitionLinkProps {
    activeClassName?: string;
    exactMatch?: boolean;
}

export const NavTransitionLink = forwardRef<HTMLAnchorElement, NavTransitionLinkProps>(
    (
        {
            to,
            activeClassName = 'text-primary font-semibold',
            exactMatch = false,
            className = '',
            ...props
        },
        ref
    ) => {
        // Simple active state check (in a real app, you'd use useLocation)
        const isActive = exactMatch
            ? window.location.pathname === to
            : window.location.pathname.startsWith(to);

        const navClassName = `
      ${className}
      ${isActive ? activeClassName : ''}
      hover:text-primary transition-colors duration-200
    `.trim();

        return (
            <TransitionLink
                ref={ref}
                to={to}
                className={navClassName}
                aria-current={isActive ? 'page' : undefined}
                {...props}
            />
        );
    }
);

NavTransitionLink.displayName = 'NavTransitionLink';

export default TransitionLink;
