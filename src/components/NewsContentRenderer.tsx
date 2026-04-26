'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { measureThenMutate } from '@/lib/performance/domBatch';

interface NewsContentRendererProps {
    html: string;
    className?: string;
}

interface PollState {
    votes: number[];
    selected: number | null;
    voted: number | null;
}

export function PollWidget({ question, options }: { question: string; options: string[] }) {
    const questionId = useId();
    const resultsLiveId = useId();
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const [poll, setPoll] = useState<PollState>({
        votes: options.map(() => Math.floor(Math.random() * 20) + 1),
        selected: null,
        voted: null,
    });

    const totalVotes = poll.votes.reduce((a, b) => a + b, 0);
    const hasSubmitted = poll.voted !== null;

    const percentages = useMemo(
        () =>
            poll.votes.map((vote) => (totalVotes > 0 ? Math.round((vote / totalVotes) * 100) : 0)),
        [poll.votes, totalVotes]
    );

    const handleSelect = useCallback((index: number) => {
        setPoll((prev) => {
            if (prev.voted !== null) return prev;
            return { ...prev, selected: index };
        });
    }, []);

    const handleSubmit = useCallback(() => {
        setPoll((prev) => {
            if (prev.voted !== null) return prev;
            if (prev.selected === null) return prev;
            const newVotes = [...prev.votes];
            newVotes[prev.selected] += 1;
            return { ...prev, votes: newVotes, voted: prev.selected };
        });
    }, []);

    const moveFocus = useCallback((nextIndex: number) => {
        const target = optionRefs.current[nextIndex];
        if (target) target.focus();
    }, []);

    const handleOptionKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
            if (hasSubmitted) return;

            const lastIndex = options.length - 1;

            if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                event.preventDefault();
                const next = index >= lastIndex ? 0 : index + 1;
                handleSelect(next);
                moveFocus(next);
                return;
            }

            if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                event.preventDefault();
                const prev = index <= 0 ? lastIndex : index - 1;
                handleSelect(prev);
                moveFocus(prev);
                return;
            }

            if (event.key === 'Home') {
                event.preventDefault();
                handleSelect(0);
                moveFocus(0);
                return;
            }

            if (event.key === 'End') {
                event.preventDefault();
                handleSelect(lastIndex);
                moveFocus(lastIndex);
                return;
            }

            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleSelect(index);
            }
        },
        [handleSelect, hasSubmitted, moveFocus, options.length]
    );

    return (
        <section
            className="my-6 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-white/95 via-[rgba(240,232,239,0.55)] to-[rgba(237,232,245,0.5)] p-5 shadow-[0_16px_40px_-26px_rgba(45,32,44,0.35)] sm:p-7"
            role="region"
            aria-labelledby={questionId}
            aria-describedby={hasSubmitted ? resultsLiveId : undefined}
        >
            <div className="mb-2 flex items-center gap-2">
                <span className="h-px w-8 bg-primary/35" aria-hidden="true" />
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-primary/70">
                    Ankieta
                </span>
            </div>
            <h4
                id={questionId}
                className="mb-5 text-lg font-semibold leading-relaxed text-[var(--dark-plum,#2d202c)] sm:text-xl"
            >
                {question}
            </h4>
            <div className="space-y-3" role="radiogroup" aria-labelledby={questionId}>
                {options.map((opt, i) => {
                    const pct = percentages[i] ?? 0;
                    const isSelected = poll.selected === i;
                    const isSubmittedSelection = poll.voted === i;

                    return (
                        <div
                            key={i}
                            className={`relative overflow-hidden rounded-2xl border transition-all duration-500 ${
                                isSubmittedSelection
                                    ? 'border-primary/45 bg-white/95 shadow-[0_10px_24px_-18px_rgba(206,162,119,0.75)]'
                                    : hasSubmitted
                                      ? 'border-primary/20 bg-white/80'
                                      : isSelected
                                        ? 'border-primary/35 bg-primary/[0.045]'
                                        : 'border-primary/15 bg-white/90'
                            }`}
                        >
                            {hasSubmitted && (
                                <div
                                    className={`pointer-events-none absolute inset-y-0 left-0 rounded-r-2xl transition-all duration-700 ease-out ${
                                        isSubmittedSelection
                                            ? 'bg-gradient-to-r from-primary/20 via-primary/10 to-transparent'
                                            : 'bg-gradient-to-r from-[rgba(237,232,245,0.55)] to-transparent'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                    aria-hidden="true"
                                />
                            )}
                            <button
                                ref={(el) => {
                                    optionRefs.current[i] = el;
                                }}
                                type="button"
                                onClick={() => handleSelect(i)}
                                onKeyDown={(event) => handleOptionKeyDown(event, i)}
                                disabled={hasSubmitted}
                                role="radio"
                                aria-checked={isSelected}
                                aria-label={`${opt}. ${pct}%`}
                                tabIndex={
                                    poll.selected === null
                                        ? i === 0
                                            ? 0
                                            : -1
                                        : isSelected
                                          ? 0
                                          : -1
                                }
                                className={`relative flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
                                    hasSubmitted
                                        ? 'cursor-default'
                                        : 'hover:bg-white/70 active:scale-[0.998]'
                                }`}
                            >
                                <span
                                    className={`text-sm font-medium leading-relaxed sm:text-[0.95rem] ${
                                        isSelected || isSubmittedSelection
                                            ? 'text-[var(--dark-plum,#2d202c)]'
                                            : 'text-[var(--dark-plum,#2d202c)]/82'
                                    }`}
                                >
                                    {opt}
                                </span>
                                <span className="ml-auto flex min-w-[5.5rem] items-center justify-end gap-2 whitespace-nowrap text-right">
                                    {hasSubmitted && (
                                        <span
                                            className={`text-[0.7rem] font-medium tabular-nums text-[var(--dark-plum,#2d202c)]/60 ${
                                                isSubmittedSelection
                                                    ? 'text-[var(--dark-plum,#2d202c)]/75'
                                                    : ''
                                            }`}
                                        >
                                            {poll.votes[i]} gł.
                                        </span>
                                    )}
                                    {hasSubmitted && (
                                        <span
                                            className={`text-xs font-semibold tabular-nums sm:text-sm ${
                                                isSubmittedSelection
                                                    ? 'text-primary'
                                                    : 'text-[var(--dark-plum,#2d202c)]/62'
                                            }`}
                                        >
                                            {pct}%
                                        </span>
                                    )}
                                </span>
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-transparent pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p
                    id={resultsLiveId}
                    className="text-xs font-medium tracking-[0.08em] text-[var(--dark-plum,#2d202c)]/55"
                    aria-live="polite"
                >
                    {hasSubmitted ? `${totalVotes} głosów` : 'Wybierz odpowiedź i zatwierdź głos'}
                </p>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={hasSubmitted || poll.selected === null}
                    aria-label="Zatwierdź wybraną odpowiedź"
                    className="inline-flex items-center justify-center rounded-full border border-primary/25 bg-white/85 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--dark-plum,#2d202c)] transition-all duration-300 hover:border-primary/40 hover:bg-white disabled:cursor-not-allowed disabled:border-primary/12 disabled:bg-white/60 disabled:text-[var(--dark-plum,#2d202c)]/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
                >
                    {hasSubmitted ? 'Dziękujemy' : 'Głosuj'}
                </button>
            </div>
        </section>
    );
}

export default function NewsContentRenderer({ html, className }: NewsContentRendererProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [polls, setPolls] = useState<Array<{ id: string; question: string; options: string[] }>>(
        []
    );

    useEffect(() => {
        if (!containerRef.current) return;
        const el = containerRef.current;

        const imageElements = el.querySelectorAll<HTMLImageElement>('img');
        imageElements.forEach((img) => {
            if (!img.getAttribute('loading')) {
                img.setAttribute('loading', 'lazy');
            }
            if (!img.getAttribute('decoding')) {
                img.setAttribute('decoding', 'async');
            }

            const hasWidth = img.hasAttribute('width');
            const hasHeight = img.hasAttribute('height');
            if (!hasWidth || !hasHeight) {
                if (img.closest('.news-gallery-item')) {
                    img.setAttribute('width', '1200');
                    img.setAttribute('height', '1200');
                } else if (img.closest('figure.article-figure')) {
                    img.setAttribute('width', '1600');
                    img.setAttribute('height', '900');
                }
            }
        });

        const pollElements = Array.from(el.querySelectorAll<HTMLElement>('[data-type="poll"]'));
        const pollCandidates: Array<{
            id: string;
            question: string;
            options: string[];
            element: HTMLElement;
        }> = [];

        pollElements.forEach((pollEl, i) => {
            const question = pollEl.dataset.question || '';
            let options: string[] = [];
            try {
                options = JSON.parse(pollEl.dataset.options || '[]');
            } catch {
                options = [];
            }
            if (question && options.length > 0) {
                const id = `poll-${i}`;
                pollCandidates.push({ id, question, options, element: pollEl });
            }
        });

        const embedElements = el.querySelectorAll<HTMLIFrameElement>('iframe');
        embedElements.forEach((iframe, index) => {
            if (!iframe.getAttribute('loading')) {
                iframe.setAttribute('loading', 'lazy');
            }
            if (!iframe.getAttribute('width')) {
                iframe.setAttribute('width', '560');
            }
            if (!iframe.getAttribute('height')) {
                iframe.setAttribute('height', '315');
            }
            if (!iframe.getAttribute('title')) {
                iframe.setAttribute('title', `Embedded content ${index + 1}`);
            }
            iframe.style.border = 'none';

            if (!iframe.closest('.news-embed-responsive')) {
                const currentParent = iframe.parentElement;
                if (!currentParent) {
                    return;
                }

                const responsiveWrapper = document.createElement('div');
                responsiveWrapper.className = 'news-embed-responsive';
                currentParent.insertBefore(responsiveWrapper, iframe);
                responsiveWrapper.appendChild(iframe);

                if (!responsiveWrapper.closest('.news-embed')) {
                    const outerWrapper = document.createElement('div');
                    outerWrapper.className = 'news-embed';
                    const hostParent = responsiveWrapper.parentElement;
                    if (hostParent) {
                        hostParent.insertBefore(outerWrapper, responsiveWrapper);
                        outerWrapper.appendChild(responsiveWrapper);
                    }
                }
            }
        });

        // Batch layout reads/writes to avoid forced reflow warnings.
        measureThenMutate(
            () =>
                pollCandidates.map((candidate) => ({
                    ...candidate,
                    measuredHeight: Math.ceil(candidate.element.getBoundingClientRect().height),
                })),
            (measured) => {
                const detectedPolls: Array<{ id: string; question: string; options: string[] }> = [];
                measured.forEach((candidate) => {
                    candidate.element.id = candidate.id;
                    candidate.element.style.minHeight = `${Math.max(candidate.measuredHeight, 220)}px`;
                    candidate.element.classList.add('news-poll-host');
                    candidate.element.innerHTML = '';
                    detectedPolls.push({
                        id: candidate.id,
                        question: candidate.question,
                        options: candidate.options,
                    });
                });
                setPolls(detectedPolls);
            }
        );
    }, [html]);

    return (
        <>
            <div
                ref={containerRef}
                className={className}
                dangerouslySetInnerHTML={{ __html: html }}
            />
            {polls.map((poll) => {
                const targetEl =
                    typeof document !== 'undefined' ? document.getElementById(poll.id) : null;
                if (!targetEl) return null;
                return (
                    <PollPortal key={poll.id} container={targetEl}>
                        <PollWidget question={poll.question} options={poll.options} />
                    </PollPortal>
                );
            })}
        </>
    );
}

function PollPortal({
    container,
    children,
}: {
    container: HTMLElement;
    children: React.ReactNode;
}) {
    return createPortal(children, container);
}
