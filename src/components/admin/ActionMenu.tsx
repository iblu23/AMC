'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

    const updatePosition = useCallback(() => {
        const btn = triggerRef.current;
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        setPos({
            top: rect.bottom + 8,
            left: align === 'right' ? rect.right : rect.left,
        });
    }, [align]);

    useEffect(() => {
        if (!open) return;

        updatePosition();

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        const handleScroll = () => {
            setOpen(false);
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
            window.removeEventListener('scroll', handleScroll);
        };
    }, [open, updatePosition]);

    return (
        <>
            <button
                ref={triggerRef}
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

            {open &&
                pos &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="menu"
                        style={{
                            position: 'fixed',
                            top: pos.top,
                            ...(align === 'right'
                                ? { right: window.innerWidth - pos.left }
                                : { left: pos.left }),
                        }}
                        className={
                            menuClassName ??
                            'z-[100] min-w-[192px] overflow-hidden rounded-xl border border-[#DDE2E8] bg-white shadow-[0_12px_32px_rgba(45,65,90,0.16)]'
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
                    </div>,
                    document.body
                )}
        </>
    );
}
