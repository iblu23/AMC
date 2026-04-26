'use client';

/* eslint-disable @next/next/no-img-element */
import { useState, useRef, useEffect, useCallback } from 'react';
import { FileText, Download, AlertCircle } from 'lucide-react';

interface PDFViewerProps {
    src: string;
    title?: string;
    className?: string;
    showDownload?: boolean;
    height?: string;
    thumbnailSrc?: string;
}

type ViewerState = 'thumbnail' | 'loading' | 'loaded' | 'error';

/**
 * Progressive PDF viewer for medical documents.
 * Shows a thumbnail preview initially, then loads the full PDF on demand.
 * Uses the browser's native PDF renderer via iframe for lightweight rendering.
 */
export function PDFViewer({
    src,
    title,
    className = '',
    showDownload = true,
    height = '600px',
    thumbnailSrc,
}: PDFViewerProps) {
    const [state, setState] = useState<ViewerState>('thumbnail');
    const containerRef = useRef<HTMLDivElement>(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '200px', threshold: 0.01 }
        );

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    const handleLoadPDF = useCallback(() => {
        setState('loading');
    }, []);

    const handleIframeLoad = useCallback(() => {
        setState('loaded');
    }, []);

    const handleIframeError = useCallback(() => {
        setState('error');
    }, []);

    const streamSrc = src.startsWith('/api/')
        ? src
        : `/api/documents/stream?src=${encodeURIComponent(src)}`;

    return (
        <div
            ref={containerRef}
            className={`relative rounded-xl overflow-hidden border border-gray-200 bg-white ${className}`}
            style={{ height }}
        >
            {/* Header bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-transparent">
                <div className="flex items-center gap-2 min-w-0">
                    <FileText size={16} className="text-gray-500 shrink-0" />
                    {title && (
                        <span className="text-sm font-medium text-gray-700 truncate">{title}</span>
                    )}
                </div>
                {showDownload && (
                    <a
                        href={src}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors shrink-0"
                    >
                        <Download size={14} />
                        <span>Pobierz</span>
                    </a>
                )}
            </div>

            {/* Content area */}
            <div className="relative" style={{ height: `calc(${height} - 44px)` }}>
                {/* Thumbnail preview state */}
                {state === 'thumbnail' && isInView && (
                    <button
                        onClick={handleLoadPDF}
                        className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group"
                        type="button"
                    >
                        {thumbnailSrc ? (
                            <img
                                src={thumbnailSrc}
                                alt={title || 'PDF preview'}
                                width={200}
                                height={260}
                                className="max-w-[200px] max-h-[260px] rounded-lg shadow-md object-contain"
                                loading="lazy"
                                decoding="async"
                            />
                        ) : (
                            <FileText
                                size={64}
                                className="text-gray-300 group-hover:text-gray-400 transition-colors"
                            />
                        )}
                        <span className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg group-hover:border-gray-300 group-hover:shadow-sm transition-all">
                            Otwórz dokument
                        </span>
                    </button>
                )}

                {/* Not in view placeholder */}
                {!isInView && <div className="absolute inset-0 bg-gray-50 animate-pulse" />}

                {/* Loading state */}
                {state === 'loading' && (
                    <>
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-50 z-10">
                            <div className="h-8 w-8 rounded-full bg-gray-300/70 animate-pulse" />
                            <span className="text-sm text-gray-500">Ładowanie dokumentu…</span>
                        </div>
                        <iframe
                            src={`${streamSrc}#toolbar=1&navpanes=0`}
                            className="absolute inset-0 w-full h-full border-0"
                            title={title || 'PDF document'}
                            onLoad={handleIframeLoad}
                            onError={handleIframeError}
                            sandbox="allow-same-origin allow-scripts allow-popups"
                        />
                    </>
                )}

                {/* Loaded state */}
                {state === 'loaded' && (
                    <iframe
                        src={`${streamSrc}#toolbar=1&navpanes=0`}
                        className="absolute inset-0 w-full h-full border-0"
                        title={title || 'PDF document'}
                        sandbox="allow-same-origin allow-scripts allow-popups"
                    />
                )}

                {/* Error state */}
                {state === 'error' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-50">
                        <AlertCircle size={32} className="text-red-400" />
                        <p className="text-sm text-gray-600">Nie udało się załadować dokumentu</p>
                        <div className="flex gap-2">
                            <button
                                onClick={handleLoadPDF}
                                className="px-4 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                                type="button"
                            >
                                Spróbuj ponownie
                            </button>
                            <a
                                href={src}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                Otwórz w nowej karcie
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PDFViewer;
