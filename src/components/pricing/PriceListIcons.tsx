import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function BaseIcon({ children, ...props }: IconProps) {
    return (
        <svg
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
            {...props}
        >
            {children}
        </svg>
    );
}

export function ChevronDownIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="m6 9 6 6 6-6" />
        </BaseIcon>
    );
}

export function ChevronRightIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="m9 6 6 6-6 6" />
        </BaseIcon>
    );
}

export function SearchIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
        </BaseIcon>
    );
}

export function CloseIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
        </BaseIcon>
    );
}

export function FolderTreeIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="M4 5h6l2 2h8v4H4z" />
            <path d="M8 13v2a2 2 0 0 0 2 2h2" />
            <path d="M14 13h6v6h-6z" />
        </BaseIcon>
    );
}

export function LayoutListIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="M8 6h12" />
            <path d="M8 12h12" />
            <path d="M8 18h12" />
            <path d="M4 6h.01" />
            <path d="M4 12h.01" />
            <path d="M4 18h.01" />
        </BaseIcon>
    );
}

export function GridViewIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <rect x="4" y="4" width="6" height="6" rx="1" />
            <rect x="14" y="4" width="6" height="6" rx="1" />
            <rect x="4" y="14" width="6" height="6" rx="1" />
            <rect x="14" y="14" width="6" height="6" rx="1" />
        </BaseIcon>
    );
}

export function RowsViewIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <rect x="4" y="4" width="16" height="4" rx="1" />
            <rect x="4" y="10" width="16" height="4" rx="1" />
            <rect x="4" y="16" width="16" height="4" rx="1" />
        </BaseIcon>
    );
}

export function UserIcon(props: IconProps) {
    return (
        <BaseIcon {...props}>
            <path d="M18 20a6 6 0 0 0-12 0" />
            <circle cx="12" cy="8" r="4" />
        </BaseIcon>
    );
}
