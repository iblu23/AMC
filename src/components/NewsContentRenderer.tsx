'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface NewsContentRendererProps {
    html: string;
    className?: string;
}

interface PollState {
    question: string;
    options: string[];
    votes: number[];
    voted: number | null;
}

function PollWidget({ question, options }: { question: string; options: string[] }) {
    const [poll, setPoll] = useState<PollState>({
        question,
        options,
        votes: options.map(() => Math.floor(Math.random() * 20) + 1),
        voted: null,
    });

    const totalVotes = poll.votes.reduce((a, b) => a + b, 0);

    const handleVote = useCallback((index: number) => {
        setPoll((prev) => {
            if (prev.voted !== null) return prev;
            const newVotes = [...prev.votes];
            newVotes[index] += 1;
            return { ...prev, votes: newVotes, voted: index };
        });
    }, []);

    return (
        <div className="my-6 rounded-2xl border border-primary/15 bg-gradient-to-br from-white via-[rgba(237,232,245,0.3)] to-[rgba(240,232,239,0.4)] p-6 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary/60">
                    Ankieta
                </span>
            </div>
            <h4 className="mb-4 text-lg font-bold text-[var(--dark-plum,#2d202c)]">
                {poll.question}
            </h4>
            <div className="space-y-2.5">
                {poll.options.map((opt, i) => {
                    const pct = totalVotes > 0 ? Math.round((poll.votes[i] / totalVotes) * 100) : 0;
                    const isSelected = poll.voted === i;
                    const hasVoted = poll.voted !== null;

                    return (
                        <button
                            key={i}
                            onClick={() => handleVote(i)}
                            disabled={hasVoted}
                            className={`relative w-full overflow-hidden rounded-xl border text-left transition-all duration-300 ${
                                isSelected
                                    ? 'border-primary/40 bg-primary/5 shadow-sm'
                                    : hasVoted
                                      ? 'border-primary/10 bg-white/60 cursor-default'
                                      : 'border-primary/15 bg-white hover:border-primary/30 hover:bg-primary/[0.02] hover:shadow-sm active:scale-[0.995]'
                            }`}
                        >
                            {hasVoted && (
                                <div
                                    className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out ${
                                        isSelected ? 'bg-primary/10' : 'bg-[rgba(237,232,245,0.35)]'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                />
                            )}
                            <div className="relative flex items-center justify-between px-4 py-3">
                                <span
                                    className={`text-sm font-medium ${
                                        isSelected
                                            ? 'text-[var(--dark-plum,#2d202c)]'
                                            : 'text-[var(--dark-plum,#2d202c)]/80'
                                    }`}
                                >
                                    {opt}
                                </span>
                                {hasVoted && (
                                    <span
                                        className={`ml-3 text-xs font-bold tabular-nums ${
                                            isSelected
                                                ? 'text-primary'
                                                : 'text-[var(--dark-plum,#2d202c)]/50'
                                        }`}
                                    >
                                        {pct}%
                                    </span>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>
            {poll.voted !== null && (
                <p className="mt-3 text-center text-xs text-[var(--dark-plum,#2d202c)]/50">
                    {totalVotes} głosów
                </p>
            )}
        </div>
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

        const pollElements = el.querySelectorAll<HTMLElement>('[data-type="poll"]');
        const detectedPolls: Array<{ id: string; question: string; options: string[] }> = [];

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
                pollEl.id = id;
                pollEl.innerHTML = '';
                detectedPolls.push({ id, question, options });
            }
        });

        const embedElements = el.querySelectorAll<HTMLElement>('.news-embed-responsive iframe');
        embedElements.forEach((iframe) => {
            const src = iframe.getAttribute('src');
            if (src) {
                iframe.setAttribute('loading', 'lazy');
                iframe.style.border = 'none';
            }
        });

        if (detectedPolls.length > 0) {
            setPolls(detectedPolls);
        }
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
