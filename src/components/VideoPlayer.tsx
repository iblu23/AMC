'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AlertCircle,
    Maximize2,
    Pause,
    Play,
    RotateCcw,
    Volume2,
    VolumeX,
    PictureInPicture,
} from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import { safeMediaSrc } from '@/utils/mediaUrl';
import {
    useVideoIntersection,
    usePictureInPicture,
    useVideoTouchGestures,
    useIsMobile,
    useNetworkQuality,
} from '@/hooks/useVideoOptimizations';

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
    enableLazyLoad?: boolean;
    enableTouchGestures?: boolean;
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
    enableLazyLoad = true,
    enableTouchGestures = true,
}: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [playing, setPlaying] = useState(false);
    const [muting, setMuting] = useState(muted);
    const [error, setError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [showControls, setShowControls] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isSeeking, setIsSeeking] = useState(false);
    const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Performance hooks
    const { recommendedPreload } = useNetworkQuality();
    const [intersectionRef, isInViewport] = useVideoIntersection();
    const isMobile = useIsMobile();
    const { isPiPSupported, isPiPActive, togglePiP } = usePictureInPicture(videoRef);

    // Apply Intersection Observer ref to container
    useEffect(() => {
        if (containerRef.current && intersectionRef.current === null) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (intersectionRef as any).current = containerRef.current;
        }
    }, [intersectionRef]);

    // Enable touch gestures on mobile
    useVideoTouchGestures(videoRef, enableTouchGestures && isMobile);

    // Determine effective preload strategy
    const effectivePreload =
        enableLazyLoad && !isInViewport ? 'none' : preload !== 'none' ? recommendedPreload : 'none';

    const normalizedSrc = useMemo(() => safeMediaSrc(src), [src]);
    const normalizedPoster = useMemo(() => (poster ? safeMediaSrc(poster) : undefined), [poster]);
    const normalizedCaptions = useMemo(
        () => captions.map((caption) => ({ ...caption, src: safeMediaSrc(caption.src) })),
        [captions]
    );

    // Reset error state whenever the source changes so new media gets a fresh try.
    useEffect(() => {
        setError(false);
    }, [normalizedSrc, reloadKey]);

    // Track video time and duration
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleTimeUpdate = () => {
            setCurrentTime(video.currentTime);
        };

        const handleLoadedMetadata = () => {
            setDuration(video.duration);
        };

        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('loadedmetadata', handleLoadedMetadata);

        return () => {
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
    }, []);

    // Auto-hide controls on mobile after 3s of inactivity
    const resetControlsTimeout = useCallback(() => {
        if (!isMobile) return;

        if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
        }

        setShowControls(true);

        if (playing) {
            controlsTimeoutRef.current = setTimeout(() => {
                setShowControls(false);
            }, 3000);
        }
    }, [isMobile, playing]);

    const handleContainerTap = useCallback(() => {
        if (!isMobile) return;
        resetControlsTimeout();
    }, [isMobile, resetControlsTimeout]);

    // Show controls when playing state changes
    useEffect(() => {
        if (isMobile) {
            resetControlsTimeout();
        }
    }, [playing, isMobile, resetControlsTimeout]);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (controlsTimeoutRef.current) {
                clearTimeout(controlsTimeoutRef.current);
            }
        };
    }, []);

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

    const handleSeek = useCallback(
        (event: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
            const video = videoRef.current;
            if (!video || duration <= 0) return;

            const target = event.currentTarget;
            const rect = target.getBoundingClientRect();
            const clientX = 'touches' in event ? (event.touches[0]?.clientX ?? 0) : event.clientX;
            const x = clientX - rect.left;
            const percent = Math.max(0, Math.min(1, x / rect.width));
            const newTime = percent * duration;

            video.currentTime = newTime;
            setCurrentTime(newTime);
        },
        [duration]
    );

    const handleSeekStart = useCallback(() => {
        setIsSeeking(true);
    }, []);

    const handleSeekEnd = useCallback(() => {
        setIsSeeking(false);
    }, []);

    const progressPercent =
        duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;

    const controlsVisible = !isMobile || showControls || !playing;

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
            ref={containerRef}
            onClick={handleContainerTap}
            onTouchStart={handleContainerTap}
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
                    {/* Render video only if in viewport (when lazy loading enabled) */}
                    {(!enableLazyLoad || isInViewport) && (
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
                            preload={effectivePreload}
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
                    )}

                    {/* Placeholder when lazy loading and not yet visible */}
                    {enableLazyLoad && !isInViewport && (
                        <div className="flex aspect-[16/10] w-full items-center justify-center">
                            <span className="text-xs text-white/60">Loading video...</span>
                        </div>
                    )}

                    {/* ARIA live region for screen readers */}
                    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                        {playing && 'Video is playing'}
                        {!playing &&
                            `Video is paused${isMobile ? '. Double-tap sides to seek.' : ''}`}
                        {isPiPActive && 'Picture-in-picture mode active'}
                    </div>

                    {/* Bottom control bar — visible on hover / focus-within or always on mobile */}
                    <div
                        className={`absolute inset-x-0 bottom-0 z-20 space-y-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent px-3 py-3 transition-opacity duration-200 ${
                            controlsVisible ? 'opacity-100' : 'opacity-0'
                        }`}
                        style={{
                            background:
                                'linear-gradient(to top, rgba(15,23,42,0.80) 0%, rgba(15,23,42,0.4) 60%, transparent 100%)',
                        }}
                    >
                        {/* Interactive seek bar */}
                        <div
                            className={`group/seek relative h-1 w-full cursor-pointer overflow-hidden rounded bg-white/30 transition-all hover:h-2 ${
                                isMobile ? 'h-2' : ''
                            }`}
                            role="slider"
                            aria-label="Seek video"
                            aria-valuemin={0}
                            aria-valuemax={duration}
                            aria-valuenow={currentTime}
                            onClick={handleSeek}
                            onTouchStart={handleSeekStart}
                            onTouchMove={handleSeek}
                            onTouchEnd={handleSeekEnd}
                            onMouseDown={handleSeekStart}
                            onMouseUp={handleSeekEnd}
                            tabIndex={0}
                            onKeyDown={(e) => {
                                const video = videoRef.current;
                                if (!video) return;
                                if (e.key === 'ArrowLeft') {
                                    e.preventDefault();
                                    video.currentTime = Math.max(0, video.currentTime - 5);
                                } else if (e.key === 'ArrowRight') {
                                    e.preventDefault();
                                    video.currentTime = Math.min(duration, video.currentTime + 5);
                                }
                            }}
                        >
                            <div
                                className="pointer-events-none h-full rounded bg-white transition-all duration-200 ease-in-out"
                                style={{ width: `${progressPercent}%` }}
                            >
                                {/* Seek handle */}
                                <div
                                    className={`absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 translate-x-1/2 rounded-full bg-white opacity-0 shadow-lg transition-opacity group-hover/seek:opacity-100 ${
                                        isMobile || isSeeking ? 'opacity-100' : ''
                                    }`}
                                />
                            </div>
                        </div>

                        {/* Control buttons */}
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={togglePlay}
                                aria-label={playing ? 'Pause video' : 'Play video'}
                                className={`flex items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] ${isMobile ? 'h-10 w-10' : 'h-8 w-8'}`}
                            >
                                {playing ? (
                                    <Pause className={isMobile ? 'h-5 w-5' : 'h-4 w-4'} />
                                ) : (
                                    <Play
                                        className={`${isMobile ? 'h-5 w-5' : 'h-4 w-4'} translate-x-px`}
                                    />
                                )}
                            </button>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={toggleMute}
                                    aria-label={muting ? 'Unmute video' : 'Mute video'}
                                    className={`flex items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] ${isMobile ? 'h-10 w-10' : 'h-8 w-8'}`}
                                >
                                    {muting ? (
                                        <VolumeX className={isMobile ? 'h-5 w-5' : 'h-4 w-4'} />
                                    ) : (
                                        <Volume2 className={isMobile ? 'h-5 w-5' : 'h-4 w-4'} />
                                    )}
                                </button>
                                {isPiPSupported && (
                                    <button
                                        type="button"
                                        onClick={() => void togglePiP()}
                                        aria-label={
                                            isPiPActive
                                                ? 'Exit picture-in-picture'
                                                : 'Enter picture-in-picture'
                                        }
                                        aria-pressed={isPiPActive}
                                        className={`flex items-center justify-center rounded-full border border-white/30 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] ${isMobile ? 'h-10 w-10' : 'h-8 w-8'} ${isPiPActive ? 'bg-white/30' : 'bg-white/20'}`}
                                    >
                                        <PictureInPicture
                                            className={isMobile ? 'h-4 w-4' : 'h-3.5 w-3.5'}
                                        />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={requestFullscreen}
                                    aria-label="Fullscreen"
                                    className={`flex items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] ${isMobile ? 'h-10 w-10' : 'h-8 w-8'}`}
                                >
                                    <Maximize2 className={isMobile ? 'h-4 w-4' : 'h-4 w-4'} />
                                </button>
                            </div>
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
                            <span
                                className={`flex items-center justify-center rounded-full border border-[rgba(206,163,120,0.55)] bg-[rgba(255,255,255,0.82)] text-[rgba(63,33,46,0.9)] shadow-[0_8px_20px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-md transition duration-200 hover:scale-105 hover:bg-white ${isMobile ? 'h-16 w-16' : 'h-14 w-14'}`}
                            >
                                <Play
                                    className={`${isMobile ? 'h-7 w-7' : 'h-6 w-6'} translate-x-0.5`}
                                    aria-hidden
                                />
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
