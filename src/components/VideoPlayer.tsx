'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import { safeMediaSrc } from '@/utils/mediaUrl';

export interface VideoPlayerCaption {
    src: string;
    srclang: string;
    label: string;
    default?: boolean;
}

interface VideoPlayerProps {
    src: string;
    poster?: string;
    captions?: VideoPlayerCaption[];
    title?: string;
    className?: string;
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
    preload?: 'none' | 'metadata' | 'auto';
}

function friendlyTitle(title: string | undefined): string | undefined {
    if (!title) return undefined;
    // Strip common extension to keep the visible error text clean.
    return title.replace(/\.(mp4|webm|mov|m4v|mkv|avi)$/i, '').trim() || undefined;
}

export default function VideoPlayer({
    src,
    poster,
    captions = [],
    title,
    className,
    autoplay = false,
    muted = false,
    loop = false,
    preload = 'metadata',
}: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [playing, setPlaying] = useState(false);
    const [muting, setMuting] = useState(muted);
    const [error, setError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    const normalizedSrc = useMemo(() => safeMediaSrc(src), [src]);
    const normalizedPoster = useMemo(
        () => (poster ? safeMediaSrc(poster) : undefined),
        [poster]
    );
    const normalizedCaptions = useMemo(
        () => captions.map((caption) => ({ ...caption, src: safeMediaSrc(caption.src) })),
        [captions]
    );

    // Reset error state whenever the source changes so new media gets a fresh try.
    useEffect(() => {
        setError(false);
    }, [normalizedSrc, reloadKey]);

    const togglePlay = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) {
            video.play().catch(() => {
                // play() can reject for autoplay policy / aborted load.
                setError(true);
            });
        } else {
            video.pause();
        }
    };

    const toggleMute = () => {
        const video = videoRef.current;
        if (!video) return;
        video.muted = !video.muted;
        setMuting(video.muted);
    };

    const requestFullscreen = () => {
        void videoRef.current?.requestFullscreen();
    };

    const retry = () => {
        setReloadKey((key) => key + 1);
    };

    if (error) {
        const cleanedTitle = friendlyTitle(title);
        return (
            <div
                role="alert"
                className={cn(
                    'flex flex-col items-center justify-center gap-3 rounded-[1.1rem] border border-[rgba(206,163,120,0.45)] bg-[rgba(248,250,252,0.7)] p-6 text-center',
                    className
                )}
            >
                <AlertCircle className="h-8 w-8 text-[rgba(119,82,98,0.7)]" aria-hidden />
                <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-800">Unable to load video.</p>
                    {cleanedTitle ? (
                        <p className="break-words text-xs text-slate-600">{cleanedTitle}</p>
                    ) : null}
                </div>
                <button
                    type="button"
                    onClick={retry}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/50 bg-white/70 px-3 py-1 text-xs font-semibold text-slate-800 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'group relative overflow-hidden rounded-[1.1rem] border border-[rgba(206,163,120,0.45)] bg-[linear-gradient(140deg,rgba(255,255,255,0.78)_0%,rgba(248,250,252,0.7)_45%,rgba(241,245,249,0.62)_100%)] shadow-[0_24px_48px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-[20px]',
                className
            )}
        >
            {/* Glass shimmer overlay */}
            <div
                className="pointer-events-none absolute inset-0 z-10 opacity-70"
                style={{
                    background:
                        'radial-gradient(circle at 14% 16%, rgba(119,82,98,0.2) 0%, transparent 45%), radial-gradient(circle at 84% 0%, rgba(206,163,120,0.26) 0%, transparent 42%), linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 36%)',
                }}
                aria-hidden="true"
            />

            <div className="relative p-2 sm:p-2.5">
                <div className="relative overflow-hidden rounded-[0.95rem] border border-white/65 bg-black shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                    {/* Video element — captions are attached via <track> children below */}
                    <video
                        // key forces a fresh <video> element on retry so the browser
                        // performs a clean reload rather than re-using the cached
                        // failed resource.
                        key={`${normalizedSrc}::${reloadKey}`}
                        ref={videoRef}
                        src={normalizedSrc}
                        poster={normalizedPoster}
                        autoPlay={autoplay}
                        muted={muting}
                        loop={loop}
                        preload={preload}
                        playsInline
                        className="aspect-[16/10] w-full object-contain"
                        title={title}
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onEnded={() => setPlaying(false)}
                        onError={(event) => {
                            if (process.env.NODE_ENV !== 'production') {
                                const err = (event.currentTarget as HTMLVideoElement).error;
                                // eslint-disable-next-line no-console
                                console.warn('[VideoPlayer] failed to load', {
                                    src: normalizedSrc,
                                    code: err?.code,
                                    message: err?.message,
                                });
                            }
                            setError(true);
                        }}
                    >
                        {normalizedCaptions.map((track) => (
                            <track
                                key={track.srclang}
                                kind="subtitles"
                                src={track.src}
                                srcLang={track.srclang}
                                label={track.label}
                                default={track.default}
                            />
                        ))}
                    </video>

                    {/* Bottom control bar — visible on hover / focus-within */}
                    <div
                        className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 px-3 py-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100"
                        style={{
                            background:
                                'linear-gradient(to top, rgba(15,23,42,0.72) 0%, transparent 100%)',
                        }}
                    >
                        <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={playing ? 'Pause video' : 'Play video'}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                        >
                            {playing ? (
                                <Pause className="h-4 w-4" />
                            ) : (
                                <Play className="h-4 w-4 translate-x-px" />
                            )}
                        </button>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={toggleMute}
                                aria-label={muting ? 'Unmute video' : 'Mute video'}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                            >
                                {muting ? (
                                    <VolumeX className="h-4 w-4" />
                                ) : (
                                    <Volume2 className="h-4 w-4" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={requestFullscreen}
                                aria-label="Fullscreen"
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                            >
                                <Maximize2 className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Central play button — shown when paused */}
                    {!playing && (
                        <button
                            type="button"
                            onClick={togglePlay}
                            aria-label="Play video"
                            className="absolute inset-0 z-20 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                        >
                            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[rgba(206,163,120,0.55)] bg-[rgba(255,255,255,0.82)] text-[rgba(63,33,46,0.9)] shadow-[0_8px_20px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-md transition duration-200 hover:scale-105 hover:bg-white">
                                <Play className="h-6 w-6 translate-x-0.5" aria-hidden />
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
