'use client';

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * RefreshIndicator
 *
 * Subtle background refresh indicator for soft-refetch polling
 * Appears in header when data is being refreshed in background without blocking UI
 *
 * Accessibility:
 * - aria-live="polite" for announcement
 * - aria-busy dynamically reflects refresh state
 * - Hidden from screen readers if not relevant
 */
export const RefreshIndicator = memo(
    ({ isRefreshing, message }: { isRefreshing: boolean; message?: string }) => (
        <AnimatePresence>
            {isRefreshing && (
                <motion.div
                    initial={{ opacity: 0, y: -2 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-[#866877]"
                    style={{
                        background:
                            'linear-gradient(135deg,rgba(255,253,250,0.9) 0%,rgba(245,237,228,0.75) 100%)',
                        border: '1px solid rgba(174,145,157,0.3)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 8px -2px rgba(63,33,46,0.06)',
                    }}
                    aria-live="polite"
                    aria-busy={isRefreshing}
                    role="status"
                >
                    {/* Shimmer dot animation */}
                    <motion.div
                        animate={{ opacity: [0.6, 1, 0.6] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
                        className="h-2 w-2 rounded-full flex-shrink-0"
                        style={{
                            background:
                                'linear-gradient(135deg,#977C89 0%,#866877 50%,#775262 100%)',
                            boxShadow: '0 0 8px rgba(119,82,98,0.4)',
                        }}
                        aria-hidden
                    />
                    {message ? (
                        <span>{message}</span>
                    ) : (
                        <>
                            <span className="sr-only">Refreshing price list data</span>
                            <span aria-hidden className="hidden sm:inline">
                                Updating prices...
                            </span>
                            <span aria-hidden className="inline sm:hidden">
                                Updating...
                            </span>
                        </>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    )
);
RefreshIndicator.displayName = 'RefreshIndicator';

export default RefreshIndicator;
