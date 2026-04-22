'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { AdminApiError, adminApi } from '@/services/adminApi';
import ProtectedRoute from '@/components/ProtectedRoute';
import {
    AdminAccessProvider,
    hasAllPermissionsAccess,
    hasAnyPermissionAccess,
    hasPermissionAccess,
    hasRoleAccess,
} from '@/features/auth/components/AdminAccessContext';
import type { AuthStatus, AuthUser } from '@/features/auth/types';

interface AdminSessionManagerProps {
    locale: string;
    children: React.ReactNode;
}

type SessionSyncEvent = {
    type: 'activity' | 'extend' | 'logout';
    reason?: 'idle' | 'manual' | 'tab-close' | 'unauthorized' | 'remote-logout' | 'session-error';
    source: string;
    ts: number;
};

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
    'mousedown',
    'mousemove',
    'keydown',
    'scroll',
    'touchstart',
    'click',
];

const SESSION_SYNC_STORAGE_KEY = 'amc_admin_session_sync_event';
const SESSION_TIMEOUT_OVERRIDE_KEY = 'amc_admin_session_timeout_minutes';
const AUTH_CACHE_KEY = 'amc_sc_auth:verified';
const ALLOWED_TIMEOUT_MINUTES = [15, 30, 60] as const;
const DEFAULT_TIMEOUT_MINUTES = 30;
const DEFAULT_WARNING_MINUTES = 3;

function getTimeoutMinutes(): number {
    if (typeof window !== 'undefined') {
        const overrideValue = Number.parseInt(
            window.localStorage.getItem(SESSION_TIMEOUT_OVERRIDE_KEY) ?? '',
            10
        );
        if (
            Number.isFinite(overrideValue) &&
            ALLOWED_TIMEOUT_MINUTES.includes(
                overrideValue as (typeof ALLOWED_TIMEOUT_MINUTES)[number]
            )
        ) {
            return overrideValue;
        }
    }

    const envValue = Number.parseInt(
        process.env.NEXT_PUBLIC_ADMIN_SESSION_TIMEOUT_MINUTES ?? '',
        10
    );
    if (
        Number.isFinite(envValue) &&
        ALLOWED_TIMEOUT_MINUTES.includes(envValue as (typeof ALLOWED_TIMEOUT_MINUTES)[number])
    ) {
        return envValue;
    }

    return DEFAULT_TIMEOUT_MINUTES;
}

function getWarningMinutes(timeoutMinutes: number): number {
    const envValue = Number.parseInt(
        process.env.NEXT_PUBLIC_ADMIN_SESSION_WARNING_MINUTES ?? '',
        10
    );
    const warning = Number.isFinite(envValue) ? envValue : DEFAULT_WARNING_MINUTES;
    return Math.max(1, Math.min(timeoutMinutes - 1, warning));
}

function clearSessionClientData() {
    if (typeof window === 'undefined') {
        return;
    }

    window.sessionStorage.removeItem(AUTH_CACHE_KEY);
    window.localStorage.removeItem('admin_token');
}

function resolveLoginRedirectReason(
    reason: SessionSyncEvent['reason']
): 'idle' | 'manual' | 'closed' | 'signed-out' | 'expired' {
    switch (reason) {
        case 'idle':
            return 'idle';
        case 'manual':
            return 'manual';
        case 'tab-close':
            return 'closed';
        case 'remote-logout':
            return 'signed-out';
        case 'unauthorized':
        case 'session-error':
        default:
            return 'expired';
    }
}

function isAuthorizationError(error: unknown): boolean {
    return error instanceof AdminApiError && (error.status === 401 || error.status === 403);
}

export default function AdminSessionManager({ locale, children }: AdminSessionManagerProps) {
    const pathname = usePathname();
    const { t } = useTranslation();
    const instanceIdRef = useRef<string>(
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `session-${Date.now()}-${Math.random()}`
    );

    const timeoutMinutes = useMemo(() => getTimeoutMinutes(), []);
    const timeoutMs = timeoutMinutes * 60_000;
    const warningMinutes = useMemo(() => getWarningMinutes(timeoutMinutes), [timeoutMinutes]);
    const warningMs = warningMinutes * 60_000;

    const isPublicAdminRoute =
        pathname?.endsWith('/admin/login') === true ||
        pathname?.endsWith('/admin/no-access') === true;
    const [isWarningOpen, setIsWarningOpen] = useState(false);
    const [secondsRemaining, setSecondsRemaining] = useState(Math.floor(warningMs / 1000));
    const [isAuthenticating, setIsAuthenticating] = useState(!isPublicAdminRoute);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

    const logoutTimerRef = useRef<number | null>(null);
    const warningTimerRef = useRef<number | null>(null);
    const warningTickRef = useRef<number | null>(null);
    const lastActivityAtRef = useRef<number>(Date.now());
    const lastActivityBroadcastAtRef = useRef<number>(0);
    const isLoggingOutRef = useRef<boolean>(false);
    const channelRef = useRef<BroadcastChannel | null>(null);

    const clearTimers = useCallback(() => {
        if (logoutTimerRef.current != null) {
            window.clearTimeout(logoutTimerRef.current);
            logoutTimerRef.current = null;
        }

        if (warningTimerRef.current != null) {
            window.clearTimeout(warningTimerRef.current);
            warningTimerRef.current = null;
        }

        if (warningTickRef.current != null) {
            window.clearInterval(warningTickRef.current);
            warningTickRef.current = null;
        }
    }, []);

    const redirectToLogin = useCallback(
        (reason: SessionSyncEvent['reason']) => {
            if (typeof window === 'undefined') {
                return;
            }

            const normalizedReason = resolveLoginRedirectReason(reason);
            const query = new URLSearchParams({ reason: normalizedReason });
            window.location.href = `/${locale}/admin/login?${query.toString()}`;
        },
        [locale]
    );

    const broadcastEvent = useCallback((event: Omit<SessionSyncEvent, 'source' | 'ts'>) => {
        const payload: SessionSyncEvent = {
            ...event,
            source: instanceIdRef.current,
            ts: Date.now(),
        };

        try {
            if (channelRef.current) {
                channelRef.current.postMessage(payload);
            }
        } catch {
            // no-op
        }

        try {
            window.localStorage.setItem(SESSION_SYNC_STORAGE_KEY, JSON.stringify(payload));
        } catch {
            // no-op
        }
    }, []);

    const logoutWithReason = useCallback(
        async (
            reason: SessionSyncEvent['reason'],
            options?: { keepalive?: boolean; redirect?: boolean; broadcast?: boolean }
        ) => {
            if (isLoggingOutRef.current) {
                return;
            }

            isLoggingOutRef.current = true;
            setIsLoggingOut(true);
            clearTimers();
            clearSessionClientData();
            setCurrentUser(null);

            const shouldBroadcast = options?.broadcast !== false;
            if (shouldBroadcast) {
                broadcastEvent({ type: 'logout', reason });
            }

            if (options?.keepalive) {
                try {
                    if (
                        typeof navigator !== 'undefined' &&
                        typeof navigator.sendBeacon === 'function'
                    ) {
                        navigator.sendBeacon(
                            '/api/auth/logout',
                            new Blob(['{}'], { type: 'application/json' })
                        );
                    } else {
                        await fetch('/api/auth/logout', {
                            method: 'POST',
                            credentials: 'include',
                            keepalive: true,
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ reason }),
                        });
                    }
                } catch {
                    // no-op
                }
            } else {
                try {
                    await adminApi.logout();
                } catch {
                    adminApi.clearToken();
                }
            }

            if (options?.redirect !== false) {
                redirectToLogin(reason);
            }
        },
        [broadcastEvent, clearTimers, redirectToLogin]
    );

    const scheduleTimers = useCallback(() => {
        clearTimers();
        setIsWarningOpen(false);

        const now = Date.now();
        const millisUntilWarning = Math.max(0, timeoutMs - warningMs);
        const warningTarget = now + millisUntilWarning;
        const logoutTarget = now + timeoutMs;

        warningTimerRef.current = window.setTimeout(() => {
            setIsWarningOpen(true);
            setSecondsRemaining(Math.max(0, Math.ceil((logoutTarget - Date.now()) / 1000)));

            warningTickRef.current = window.setInterval(() => {
                setSecondsRemaining((previous) => {
                    if (previous <= 1) {
                        if (warningTickRef.current != null) {
                            window.clearInterval(warningTickRef.current);
                            warningTickRef.current = null;
                        }
                        return 0;
                    }
                    return previous - 1;
                });
            }, 1000);
        }, warningTarget - now);

        logoutTimerRef.current = window.setTimeout(() => {
            void logoutWithReason('idle');
        }, logoutTarget - now);
    }, [clearTimers, logoutWithReason, timeoutMs, warningMs]);

    const markActivity = useCallback(
        (broadcast = true) => {
            const now = Date.now();
            if (now - lastActivityAtRef.current < 1000) {
                return;
            }

            lastActivityAtRef.current = now;
            scheduleTimers();

            if (broadcast && now - lastActivityBroadcastAtRef.current >= 10_000) {
                lastActivityBroadcastAtRef.current = now;
                broadcastEvent({ type: 'activity' });
            }
        },
        [broadcastEvent, scheduleTimers]
    );

    const extendSession = useCallback(async () => {
        try {
            await adminApi.extendSession();
            const refreshedUser = await adminApi.getCurrentUser({ bypassCache: true });
            if (refreshedUser.data) {
                setCurrentUser(refreshedUser.data);
            }
            setIsWarningOpen(false);
            setSecondsRemaining(Math.floor(warningMs / 1000));
            markActivity(false);
            broadcastEvent({ type: 'extend' });
        } catch (error) {
            if (isAuthorizationError(error)) {
                await logoutWithReason('unauthorized');
                return;
            }

            // Treat transient refresh failures as recoverable; user stays signed in until
            // a confirmed unauthorized response or inactivity timeout.
            setIsWarningOpen(false);
            setSecondsRemaining(Math.floor(warningMs / 1000));
            markActivity(false);
        }
    }, [broadcastEvent, logoutWithReason, markActivity, warningMs]);

    useEffect(() => {
        if (isPublicAdminRoute) {
            setIsAuthenticating(false);
            return;
        }

        let isMounted = true;

        const verifySession = async () => {
            try {
                const response = await adminApi.getCurrentUser({ bypassCache: true });
                if (!response.data) {
                    setCurrentUser(null);
                    await logoutWithReason('unauthorized', { broadcast: false });
                    return;
                }

                if (!isMounted) {
                    return;
                }

                setCurrentUser(response.data);
                setIsAuthenticating(false);
                lastActivityAtRef.current = Date.now();
                scheduleTimers();
            } catch (error) {
                if (isAuthorizationError(error)) {
                    setCurrentUser(null);
                    await logoutWithReason('unauthorized', { broadcast: false });
                    return;
                }

                if (!isMounted) {
                    return;
                }

                // Network/server failures can be temporary; don't terminate a valid session.
                setIsAuthenticating(false);
                lastActivityAtRef.current = Date.now();
                scheduleTimers();
            }
        };

        void verifySession();

        return () => {
            isMounted = false;
        };
    }, [isPublicAdminRoute, logoutWithReason, scheduleTimers]);

    useEffect(() => {
        if (isPublicAdminRoute || isAuthenticating) {
            return;
        }

        const handleActivityEvent = () => {
            markActivity();
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState !== 'visible') {
                return;
            }

            const now = Date.now();
            if (now - lastActivityAtRef.current >= timeoutMs) {
                void logoutWithReason('idle');
                return;
            }

            markActivity(false);
        };

        const handleChannelMessage = (event: MessageEvent<SessionSyncEvent>) => {
            const payload = event.data;
            if (!payload || payload.source === instanceIdRef.current) {
                return;
            }

            if (payload.type === 'logout') {
                clearSessionClientData();
                clearTimers();
                redirectToLogin(payload.reason ?? 'remote-logout');
                return;
            }

            if (payload.type === 'activity' || payload.type === 'extend') {
                lastActivityAtRef.current = Date.now();
                scheduleTimers();
            }
        };

        const handleStorageMessage = (event: StorageEvent) => {
            if (event.key !== SESSION_SYNC_STORAGE_KEY || !event.newValue) {
                return;
            }

            try {
                const payload = JSON.parse(event.newValue) as SessionSyncEvent;
                if (!payload || payload.source === instanceIdRef.current) {
                    return;
                }

                if (payload.type === 'logout') {
                    clearSessionClientData();
                    clearTimers();
                    redirectToLogin(payload.reason ?? 'remote-logout');
                    return;
                }

                if (payload.type === 'activity' || payload.type === 'extend') {
                    lastActivityAtRef.current = Date.now();
                    scheduleTimers();
                }
            } catch {
                // no-op
            }
        };

        if (typeof BroadcastChannel !== 'undefined') {
            channelRef.current = new BroadcastChannel('amc-admin-session');
            channelRef.current.addEventListener('message', handleChannelMessage);
        }

        ACTIVITY_EVENTS.forEach((eventName) => {
            window.addEventListener(eventName, handleActivityEvent, { passive: true });
        });

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('storage', handleStorageMessage);

        return () => {
            clearTimers();

            ACTIVITY_EVENTS.forEach((eventName) => {
                window.removeEventListener(eventName, handleActivityEvent);
            });

            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('storage', handleStorageMessage);

            if (channelRef.current) {
                channelRef.current.removeEventListener('message', handleChannelMessage);
                channelRef.current.close();
                channelRef.current = null;
            }
        };
    }, [
        broadcastEvent,
        clearTimers,
        isAuthenticating,
        isPublicAdminRoute,
        logoutWithReason,
        markActivity,
        redirectToLogin,
        scheduleTimers,
        timeoutMs,
    ]);

    const authStatus: AuthStatus = isAuthenticating
        ? 'loading'
        : currentUser
          ? 'authenticated'
          : 'unauthenticated';

    const adminAccessValue = useMemo(
        () => ({
            user: currentUser,
            status: authStatus,
            refreshSession: async () => {
                try {
                    const response = await adminApi.getCurrentUser({ bypassCache: true });
                    if (!response.data) {
                        setCurrentUser(null);
                        return false;
                    }

                    setCurrentUser(response.data);
                    return true;
                } catch {
                    setCurrentUser(null);
                    return false;
                }
            },
            silentRenew: async () => {
                try {
                    await adminApi.extendSession();
                    const response = await adminApi.getCurrentUser({ bypassCache: true });
                    if (!response.data) {
                        setCurrentUser(null);
                        return false;
                    }

                    setCurrentUser(response.data);
                    return true;
                } catch {
                    return false;
                }
            },
            hasRole: (roles: readonly string[]) => hasRoleAccess(currentUser?.role, roles),
            hasPermission: (permission: string) =>
                hasPermissionAccess(currentUser?.permissions, permission),
            hasAnyPermission: (permissions: readonly string[]) =>
                hasAnyPermissionAccess(currentUser?.permissions, permissions),
            hasAllPermissions: (permissions: readonly string[]) =>
                hasAllPermissionsAccess(currentUser?.permissions, permissions),
        }),
        [authStatus, currentUser]
    );

    if (isPublicAdminRoute) {
        return <>{children}</>;
    }

    if (isAuthenticating) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8]">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                    <p className="text-xs uppercase tracking-wider text-[#8FA0B4]">
                        {t('admin.common.loading', { defaultValue: 'Loading' })}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <AdminAccessProvider value={adminAccessValue}>
            <button
                type="button"
                onClick={() => void logoutWithReason('manual')}
                disabled={isLoggingOut}
                className="fixed right-4 top-4 z-[100] rounded-full border border-[#DDE2E8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#1A2332] shadow-sm hover:bg-[#F7F9FB] disabled:opacity-60"
            >
                {t('admin.nav.logout', { defaultValue: 'Logout' })}
            </button>

            <ProtectedRoute>{children}</ProtectedRoute>

            {isWarningOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#1A2332]/45 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-[#E2E6EA] bg-white p-6 shadow-xl">
                        <h2 className="text-lg font-semibold text-[#1A2332]">
                            {t('admin.session.timeoutWarningTitle', {
                                defaultValue: 'Session expiring soon',
                            })}
                        </h2>
                        <p className="mt-2 text-sm text-[#5A6A7E]">
                            {t('admin.session.timeoutWarningDescription', {
                                defaultValue:
                                    'You will be logged out due to inactivity unless you extend your session.',
                            })}
                        </p>
                        <p className="mt-3 text-sm font-semibold text-[#1D5394]">
                            {t('admin.session.secondsRemaining', {
                                defaultValue: '{{seconds}} seconds remaining',
                                seconds: String(secondsRemaining),
                            })}
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => void logoutWithReason('manual')}
                                className="rounded-lg border border-[#DDE2E8] px-4 py-2 text-sm font-medium text-[#1A2332]"
                            >
                                {t('admin.nav.logout', { defaultValue: 'Logout' })}
                            </button>
                            <button
                                type="button"
                                onClick={() => void extendSession()}
                                className="rounded-lg bg-[#1D5394] px-4 py-2 text-sm font-medium text-white"
                            >
                                {t('admin.session.extend', { defaultValue: 'Extend session' })}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminAccessProvider>
    );
}
