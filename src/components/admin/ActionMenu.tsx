'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MoreVertical } from 'lucide-react';

type ActionMenuItem = {
    key: string;
    label: string;
    onSelect: () => void;
    icon?: ReactNode;
    disabled?: boolean;
    tone?: 'default' | 'danger';
};

type ActionMenuProps = {
    items: ActionMenuItem[];
    ariaLabel?: string;
    align?: 'left' | 'right';
    triggerClassName?: string;
    menuClassName?: string;
};

export default function ActionMenu({
    items,
    ariaLabel = 'Otwórz menu akcji',
    align = 'right',
    triggerClassName,
    menuClassName,
}: ActionMenuProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="relative inline-flex">
            <button
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={(event) => {
                    event.stopPropagation();
                    setOpen((value) => !value);
                }}
                className={
                    triggerClassName ??
                    'p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors'
                }
            >
                <MoreVertical size={16} />
            </button>

            {open && (
                <div
                    role="menu"
                    className={
                        menuClassName ??
                        `absolute top-full z-30 mt-2 min-w-[192px] overflow-hidden rounded-xl border border-[#DDE2E8] bg-white shadow-[0_12px_32px_rgba(45,65,90,0.16)] ${align === 'right' ? 'right-0' : 'left-0'}`
                    }
                >
                    <div className="py-1.5">
                        {items.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                role="menuitem"
                                disabled={item.disabled}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setOpen(false);
                                    item.onSelect();
                                }}
                                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                                    item.tone === 'danger'
                                        ? 'text-rose-600 hover:bg-rose-50'
                                        : 'text-[#1A2332] hover:bg-[#F7F9FB]'
                                } disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                                <span className="flex h-4 w-4 items-center justify-center">
                                    {item.icon ?? null}
                                </span>
                                <span>{item.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
