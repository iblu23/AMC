'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    Sparkles,
    Stethoscope,
} from 'lucide-react';
import SmartImage from '@/components/images/SmartImage';

export interface ProcedureCarouselItem {
    id: string;
    categoryKey: string;
    subCategoryKey: string | null;
    itemKey: string;
    title: string;
    description: string;
    image?: string;
    steps: string[];
}

export interface ProcedureCarouselGroup {
    key: string;
    label: string;
    description?: string;
    items: ProcedureCarouselItem[];
}

interface ProcedureDropdownCarouselProps {
    groups: ProcedureCarouselGroup[];
    onSelectItem: (categoryKey: string, subCategoryKey: string | null, itemKey: string) => void;
    dir?: 'ltr' | 'rtl' | 'auto';
    ariaLabel?: string;
}

const resolveSlidesPerView = (width: number): 1 | 2 | 3 => {
    if (width >= 1200) {
        return 3;
    }

    if (width >= 768) {
        return 2;
    }

    return 1;
};

const iconForStepIndex = (index: number) => {
    if (index % 3 === 0) {
        return Stethoscope;
    }

    if (index % 3 === 1) {
        return ShieldCheck;
    }

    return Sparkles;
};

const ProcedureDropdownCarousel = ({
    groups,
    onSelectItem,
    dir = 'auto',
    ariaLabel = 'Procedure carousel',
}: ProcedureDropdownCarouselProps) => {
    const instanceId = useId();
    const panelId = `${instanceId}-panel`;
    const listboxId = `${instanceId}-listbox`;
    const viewportId = `${instanceId}-viewport`;

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const pointerStartXRef = useRef<number | null>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [slidesPerView, setSlidesPerView] = useState<1 | 2 | 3>(1);
    const [activeIndex, setActiveIndex] = useState(0);
    const [resolvedDir, setResolvedDir] = useState<'ltr' | 'rtl'>('ltr');
    const [selectedGroupKey, setSelectedGroupKey] = useState(groups[0]?.key ?? '');

    useEffect(() => {
        if (!groups.some((group) => group.key === selectedGroupKey)) {
            setSelectedGroupKey(groups[0]?.key ?? '');
        }
    }, [groups, selectedGroupKey]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const syncSlidesPerView = () => {
            setSlidesPerView(resolveSlidesPerView(window.innerWidth));
        };

        syncSlidesPerView();
        window.addEventListener('resize', syncSlidesPerView);

        return () => {
            window.removeEventListener('resize', syncSlidesPerView);
        };
    }, []);

    useEffect(() => {
        if (dir !== 'auto') {
            setResolvedDir(dir);
            return;
        }

        if (typeof window === 'undefined') {
            return;
        }

        const rootDirection = getComputedStyle(document.documentElement).direction;
        setResolvedDir(rootDirection === 'rtl' ? 'rtl' : 'ltr');
    }, [dir]);

    const selectedGroup = useMemo(
        () => groups.find((group) => group.key === selectedGroupKey) ?? groups[0],
        [groups, selectedGroupKey]
    );

    const items = selectedGroup?.items ?? [];
    const maxIndex = Math.max(0, items.length - slidesPerView);

    useEffect(() => {
        setActiveIndex((previous) => Math.min(previous, maxIndex));
    }, [maxIndex]);

    const closeDropdown = (restoreFocus = true) => {
        setIsOpen(false);
        if (restoreFocus) {
            window.requestAnimationFrame(() => {
                triggerRef.current?.focus();
            });
        }
    };

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const onPointerDownOutside = (event: PointerEvent) => {
            const target = event.target as Node;
            if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
                return;
            }
            closeDropdown(false);
        };

        const onWindowKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeDropdown(true);
            }
        };

        window.addEventListener('pointerdown', onPointerDownOutside);
        window.addEventListener('keydown', onWindowKeyDown);

        return () => {
            window.removeEventListener('pointerdown', onPointerDownOutside);
            window.removeEventListener('keydown', onWindowKeyDown);
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        window.requestAnimationFrame(() => {
            viewportRef.current?.focus();
        });
    }, [isOpen, selectedGroupKey]);

    const goToIndex = (target: number) => {
        const clamped = Math.max(0, Math.min(maxIndex, target));
        setActiveIndex(clamped);
    };

    const goNext = () => {
        goToIndex(activeIndex + 1);
    };

    const goPrevious = () => {
        goToIndex(activeIndex - 1);
    };

    const handleArrowLogicalNext = () => {
        if (resolvedDir === 'rtl') {
            goPrevious();
            return;
        }
        goNext();
    };

    const handleArrowLogicalPrevious = () => {
        if (resolvedDir === 'rtl') {
            goNext();
            return;
        }
        goPrevious();
    };

    const pageCount = maxIndex + 1;

    return (
        <section
            className="amc-procedure-dropdown"
            data-enhanced="true"
            dir={resolvedDir}
            aria-label="Procedure browser"
        >
            <div className="amc-procedure-dropdown-header">
                <h3 className="amc-procedure-dropdown-title">Explore procedures by category</h3>
                <p className="amc-procedure-dropdown-copy">
                    Choose a category to browse curated procedures with step-by-step highlights.
                </p>
            </div>

            <button
                ref={triggerRef}
                type="button"
                className="amc-dropdown-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-haspopup="dialog"
                onClick={() => {
                    setIsOpen((previous) => !previous);
                }}
            >
                <span>{selectedGroup?.label ?? 'Select category'}</span>
                <ChevronDown
                    aria-hidden="true"
                    className={`amc-trigger-icon ${isOpen ? 'is-open' : ''}`}
                />
            </button>

            <div
                id={panelId}
                ref={panelRef}
                className={`amc-dropdown-panel ${isOpen ? 'is-open' : ''}`}
                role="dialog"
                aria-label="Procedure category and carousel"
                aria-modal="false"
            >
                <div
                    className="amc-dropdown-categories"
                    id={listboxId}
                    role="listbox"
                    aria-label="Procedure categories"
                >
                    {groups.map((group) => (
                        <button
                            key={group.key}
                            role="option"
                            aria-selected={group.key === selectedGroupKey}
                            type="button"
                            className={`amc-category-option ${group.key === selectedGroupKey ? 'is-active' : ''}`}
                            onClick={() => {
                                setSelectedGroupKey(group.key);
                                setActiveIndex(0);
                            }}
                        >
                            <span>{group.label}</span>
                        </button>
                    ))}
                </div>

                <div className="amc-carousel-shell">
                    <div className="amc-carousel-toolbar">
                        <p className="amc-carousel-description">
                            {selectedGroup?.description ??
                                'Highlighted procedures in this category.'}
                        </p>
                        <div
                            className="amc-carousel-buttons"
                            role="group"
                            aria-label="Carousel controls"
                        >
                            <button
                                type="button"
                                className="amc-nav-button"
                                onClick={handleArrowLogicalPrevious}
                                disabled={activeIndex <= 0}
                                aria-controls={viewportId}
                                aria-label="Previous procedures"
                            >
                                <ChevronLeft aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                className="amc-nav-button"
                                onClick={handleArrowLogicalNext}
                                disabled={activeIndex >= maxIndex}
                                aria-controls={viewportId}
                                aria-label="Next procedures"
                            >
                                <ChevronRight aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div
                        id={viewportId}
                        ref={viewportRef}
                        className="amc-carousel-viewport"
                        role="region"
                        aria-roledescription="carousel"
                        aria-label={ariaLabel}
                        tabIndex={0}
                        onKeyDown={(event) => {
                            if (event.key === 'ArrowLeft') {
                                event.preventDefault();
                                handleArrowLogicalPrevious();
                            }

                            if (event.key === 'ArrowRight') {
                                event.preventDefault();
                                handleArrowLogicalNext();
                            }

                            if (event.key === 'Home') {
                                event.preventDefault();
                                goToIndex(0);
                            }

                            if (event.key === 'End') {
                                event.preventDefault();
                                goToIndex(maxIndex);
                            }

                            if (event.key === 'Escape') {
                                event.preventDefault();
                                closeDropdown(true);
                            }
                        }}
                        onPointerDown={(event) => {
                            pointerStartXRef.current = event.clientX;
                        }}
                        onPointerUp={(event) => {
                            if (pointerStartXRef.current === null) {
                                return;
                            }

                            const deltaX = event.clientX - pointerStartXRef.current;
                            pointerStartXRef.current = null;

                            if (Math.abs(deltaX) < 35) {
                                return;
                            }

                            const isSwipeRight = deltaX > 0;
                            if (resolvedDir === 'rtl') {
                                if (isSwipeRight) {
                                    goNext();
                                } else {
                                    goPrevious();
                                }
                                return;
                            }

                            if (isSwipeRight) {
                                goPrevious();
                            } else {
                                goNext();
                            }
                        }}
                    >
                        <div
                            className="amc-carousel-track"
                            style={{
                                transform: `translateX(calc((100% / ${slidesPerView}) * -${activeIndex}))`,
                            }}
                        >
                            {items.map((item, index) => (
                                <article
                                    key={item.id}
                                    className="amc-procedure-slide"
                                    role="group"
                                    aria-roledescription="slide"
                                    aria-label={`${index + 1} of ${items.length}: ${item.title}`}
                                >
                                    <button
                                        type="button"
                                        className="amc-procedure-card"
                                        onClick={() =>
                                            onSelectItem(
                                                item.categoryKey,
                                                item.subCategoryKey,
                                                item.itemKey
                                            )
                                        }
                                        aria-label={`Open procedure details for ${item.title}`}
                                    >
                                        <div className="amc-procedure-media">
                                            <SmartImage
                                                src={item.image || '/images/procedures/default.png'}
                                                fallbackSrc="/images/procedures/general.webp"
                                                alt=""
                                                decorative
                                                width={640}
                                                height={400}
                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                className="amc-procedure-media-image"
                                            />
                                        </div>

                                        <div className="amc-procedure-content">
                                            <h4>{item.title}</h4>
                                            <p>{item.description}</p>
                                            <ul
                                                aria-label="Procedure highlights"
                                                className="amc-step-list"
                                            >
                                                {item.steps.slice(0, 3).map((step, stepIndex) => {
                                                    const StepIcon = iconForStepIndex(stepIndex);
                                                    return (
                                                        <li key={`${item.id}-step-${stepIndex}`}>
                                                            <StepIcon aria-hidden="true" />
                                                            <span>{step}</span>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    </button>
                                </article>
                            ))}
                        </div>
                    </div>

                    <div className="amc-dots" role="tablist" aria-label="Carousel pagination">
                        {Array.from({ length: pageCount }).map((_, pageIndex) => (
                            <button
                                key={`${selectedGroupKey}-dot-${pageIndex}`}
                                type="button"
                                role="tab"
                                aria-selected={pageIndex === activeIndex}
                                aria-controls={viewportId}
                                className={`amc-dot ${pageIndex === activeIndex ? 'is-active' : ''}`}
                                onClick={() => goToIndex(pageIndex)}
                                aria-label={`Go to slide ${pageIndex + 1}`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <style>{`
                .amc-procedure-dropdown {
                    --amc-surface: rgba(255, 253, 250, 0.82);
                    --amc-surface-strong: rgba(255, 253, 250, 0.92);
                    --amc-border: rgba(119, 82, 98, 0.24);
                    --amc-text: #3f212e;
                    --amc-text-muted: rgba(63, 33, 46, 0.82);
                    --amc-accent: #775262;
                    --amc-accent-soft: rgba(119, 82, 98, 0.14);
                    --amc-gap: 1rem;
                    border: 1px solid var(--amc-border);
                    border-radius: 1.5rem;
                    background: linear-gradient(160deg, rgba(255, 253, 250, 0.82), rgba(250, 245, 238, 0.78));
                    box-shadow: 0 14px 36px rgba(58, 35, 46, 0.1);
                    padding: 1rem;
                    margin-bottom: 1.5rem;
                }

                .amc-procedure-dropdown-header {
                    margin-bottom: 0.75rem;
                }

                .amc-procedure-dropdown-title {
                    margin: 0;
                    color: var(--amc-text);
                    font-size: clamp(1rem, 1.2vw + 0.8rem, 1.4rem);
                    line-height: 1.3;
                }

                .amc-procedure-dropdown-copy {
                    margin: 0.4rem 0 0;
                    color: var(--amc-text-muted);
                    font-size: clamp(0.85rem, 1vw + 0.6rem, 1rem);
                    line-height: 1.45;
                }

                .amc-dropdown-trigger {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 0.75rem;
                    border: 1px solid var(--amc-border);
                    border-radius: 0.9rem;
                    background: var(--amc-surface);
                    color: var(--amc-text);
                    font-weight: 600;
                    min-height: 2.85rem;
                    padding: 0.65rem 0.85rem;
                    transition: border-color 200ms ease-in-out, box-shadow 200ms ease-in-out;
                }

                .amc-dropdown-trigger:focus-visible,
                .amc-category-option:focus-visible,
                .amc-nav-button:focus-visible,
                .amc-procedure-card:focus-visible,
                .amc-dot:focus-visible,
                .amc-carousel-viewport:focus-visible {
                    outline: 2px solid var(--amc-accent);
                    outline-offset: 2px;
                }

                .amc-trigger-icon {
                    transition: transform 200ms ease-in-out;
                }

                .amc-trigger-icon.is-open {
                    transform: rotate(180deg);
                }

                .amc-dropdown-panel {
                    display: none;
                    margin-top: 0.85rem;
                    border: 1px solid var(--amc-border);
                    border-radius: 1rem;
                    background: var(--amc-surface-strong);
                    padding: 0.9rem;
                }

                .amc-dropdown-panel.is-open {
                    display: block;
                }

                .amc-dropdown-categories {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                    margin-bottom: 0.85rem;
                }

                .amc-category-option {
                    border: 1px solid var(--amc-border);
                    border-radius: 999px;
                    background: var(--amc-surface);
                    color: var(--amc-text);
                    padding: 0.4rem 0.65rem;
                    font-size: 0.76rem;
                    line-height: 1.2;
                    letter-spacing: 0.02em;
                    transition: background-color 200ms ease-in-out, border-color 200ms ease-in-out;
                }

                .amc-category-option.is-active {
                    border-color: var(--amc-accent);
                    background: var(--amc-accent-soft);
                }

                .amc-carousel-shell {
                    display: grid;
                    gap: 0.75rem;
                }

                .amc-carousel-toolbar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 0.75rem;
                }

                .amc-carousel-description {
                    margin: 0;
                    color: var(--amc-text-muted);
                    font-size: 0.85rem;
                    line-height: 1.45;
                }

                .amc-carousel-buttons {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                }

                .amc-nav-button {
                    width: 2rem;
                    height: 2rem;
                    border-radius: 999px;
                    border: 1px solid var(--amc-border);
                    background: var(--amc-surface);
                    color: var(--amc-text);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    transition: opacity 200ms ease-in-out;
                }

                .amc-nav-button:disabled {
                    opacity: 0.35;
                }

                .amc-carousel-viewport {
                    overflow: hidden;
                    border-radius: 0.95rem;
                }

                .amc-carousel-track {
                    display: flex;
                    transition: transform 280ms cubic-bezier(0.22, 0.61, 0.36, 1);
                    will-change: transform;
                }

                .amc-procedure-slide {
                    flex: 0 0 calc(100% / ${slidesPerView});
                    min-width: calc(100% / ${slidesPerView});
                    padding-inline: calc(var(--amc-gap) * 0.5);
                    box-sizing: border-box;
                }

                .amc-procedure-card {
                    width: 100%;
                    min-height: 22rem;
                    display: grid;
                    grid-template-rows: auto 1fr;
                    border: 1px solid var(--amc-border);
                    border-radius: 1rem;
                    background: var(--amc-surface);
                    color: var(--amc-text);
                    overflow: hidden;
                    text-align: start;
                    transition: transform 220ms ease-in-out, box-shadow 220ms ease-in-out;
                }

                .amc-procedure-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 26px rgba(58, 35, 46, 0.1);
                }

                .amc-procedure-media {
                    aspect-ratio: 16 / 10;
                    background: rgba(119, 82, 98, 0.1);
                }

                .amc-procedure-media-image {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }

                .amc-procedure-content {
                    display: grid;
                    align-content: start;
                    gap: 0.65rem;
                    padding: 0.75rem;
                }

                .amc-procedure-content h4 {
                    margin: 0;
                    font-size: clamp(0.9rem, 0.8vw + 0.72rem, 1.1rem);
                    line-height: 1.32;
                }

                .amc-procedure-content p {
                    margin: 0;
                    font-size: clamp(0.78rem, 0.6vw + 0.62rem, 0.93rem);
                    color: var(--amc-text-muted);
                    line-height: 1.45;
                    min-height: 3.9em;
                }

                .amc-step-list {
                    margin: 0;
                    padding: 0;
                    list-style: none;
                    display: grid;
                    gap: 0.4rem;
                }

                .amc-step-list li {
                    display: grid;
                    grid-template-columns: 1rem 1fr;
                    align-items: start;
                    gap: 0.45rem;
                    font-size: 0.75rem;
                    line-height: 1.35;
                    color: var(--amc-text);
                }

                .amc-step-list svg {
                    width: 0.85rem;
                    height: 0.85rem;
                    margin-top: 0.1rem;
                    color: var(--amc-accent);
                }

                .amc-dots {
                    display: flex;
                    justify-content: center;
                    gap: 0.4rem;
                }

                .amc-dot {
                    width: 0.55rem;
                    height: 0.55rem;
                    border-radius: 999px;
                    border: 1px solid rgba(119, 82, 98, 0.42);
                    background: rgba(119, 82, 98, 0.2);
                    transition: transform 200ms ease-in-out, background-color 200ms ease-in-out;
                }

                .amc-dot.is-active {
                    background: var(--amc-accent);
                    transform: scale(1.14);
                }

                @media (min-width: 768px) {
                    .amc-procedure-dropdown {
                        padding: 1.15rem;
                    }

                    .amc-procedure-content {
                        padding: 0.9rem;
                    }
                }

                @media (max-width: 540px) {
                    .amc-carousel-toolbar {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .amc-carousel-buttons {
                        align-self: flex-end;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .amc-carousel-track,
                    .amc-trigger-icon,
                    .amc-procedure-card,
                    .amc-dot,
                    .amc-nav-button,
                    .amc-dropdown-trigger,
                    .amc-category-option {
                        transition: none !important;
                    }
                }
            `}</style>
        </section>
    );
};

export default ProcedureDropdownCarousel;
