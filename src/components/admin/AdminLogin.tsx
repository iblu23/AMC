import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import { adminApi, AdminApiError } from '../../services/adminApi';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { useTranslation } from 'react-i18next';
import { runWebauthnAuthenticationCeremony } from '../../lib/webauthnClient';
import type { PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';

interface AdminLoginProps {
    reason?: string;
}

function mapReasonToMessage(reason: string | undefined, t: ReturnType<typeof useTranslation>['t']) {
    switch (reason) {
        case 'idle':
            return t('admin.login.reasonIdle', {
                defaultValue: 'You were logged out due to inactivity. Please sign in again.',
            });
        case 'closed':
            return t('admin.login.reasonClosed', {
                defaultValue: 'Your previous browser tab was closed and the session was ended.',
            });
        case 'manual':
            return t('admin.login.reasonManual', {
                defaultValue: 'You have been logged out successfully.',
            });
        case 'signed-out':
            return t('admin.login.reasonSignedOut', {
                defaultValue: 'Your session was ended from another tab or window.',
            });
        case 'expired':
            return t('admin.login.reasonExpired', {
                defaultValue: 'Your session expired. Please sign in again.',
            });
        default:
            return '';
    }
}

export default function AdminLogin({ reason }: AdminLoginProps) {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRegister, setIsRegister] = useState(false);
    const [name, setName] = useState('');
    const [requiresMfa, setRequiresMfa] = useState(false);
    const [useBackupCode, setUseBackupCode] = useState(false);
    const [totpCode, setTotpCode] = useState('');
    const [backupCode, setBackupCode] = useState('');

    useEffect(() => {
        const reasonMessage = mapReasonToMessage(reason, t);
        if (reasonMessage) {
            setError(reasonMessage);
        }
    }, [reason, t]);

    const getDeviceFingerprint = () => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'unknown';
        const screenResolution = `${window.screen.width}x${window.screen.height}`;

        return [
            navigator.userAgent,
            navigator.language,
            navigator.platform,
            timezone,
            screenResolution,
        ].join('|');
    };

    useEffect(() => {
        // Check if already authenticated
        const checkAuth = async () => {
            if (!adminApi.hasClientToken()) {
                return;
            }

            try {
                const response = await adminApi.getCurrentUser();
                if (response.data) {
                    window.location.href = '/admin';
                }
            } catch {
                // Stay on login when the session is not valid.
            }
        };

        checkAuth();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            let response;
            if (isRegister) {
                try {
                    response = await adminApi.register(email, password, name);
                } catch (registerError) {
                    if (
                        registerError instanceof AdminApiError &&
                        registerError.code === 'STEP_UP_REQUIRED'
                    ) {
                        const optionsResponse =
                            await adminApi.beginWebauthnAuthentication('admin.user.register');

                        if (!optionsResponse.data) {
                            throw new Error(
                                t(
                                    'admin.login.webauthnStepUpUnavailable',
                                    'Hardware key verification could not be started'
                                )
                            );
                        }

                        const assertion = await runWebauthnAuthenticationCeremony(
                            optionsResponse.data
                                .options as unknown as PublicKeyCredentialRequestOptionsJSON
                        );

                        const verificationResponse = await adminApi.finishWebauthnAuthentication({
                            challengeId: optionsResponse.data.challengeId,
                            credential: assertion,
                        });

                        const privilegedMfaToken = verificationResponse.data?.privilegedMfaToken;
                        if (!privilegedMfaToken) {
                            throw new Error(
                                t(
                                    'admin.login.webauthnStepUpFailed',
                                    'Hardware key verification failed'
                                )
                            );
                        }

                        response = await adminApi.register(email, password, name, {
                            privilegedMfaToken,
                        });
                    } else {
                        throw registerError;
                    }
                }
            } else {
                response = await adminApi.login(email, password, {
                    totpCode: requiresMfa && !useBackupCode ? totpCode : undefined,
                    backupCode: requiresMfa && useBackupCode ? backupCode : undefined,
                    deviceFingerprint: getDeviceFingerprint(),
                });
            }
            void response;
            window.location.href = '/admin';
        } catch (err) {
            if (err instanceof AdminApiError && err.code === 'MFA_REQUIRED') {
                setRequiresMfa(true);
                setError(
                    t('admin.login.mfaRequiredPrompt', 'Enter your authenticator code to continue')
                );
            } else {
                if (process.env.NODE_ENV !== 'production') {
                    logger.error('Login error:', { error: err });
                }
                setError(err instanceof Error ? err.message : t('admin.login.loginFailed'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminLayout>
            <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8] p-4">
                <div className="w-full max-w-md">
                    <div className="bg-white border border-[#E8ECF0] rounded-2xl shadow-[0_2px_16px_rgba(45,65,90,0.10)] p-8">
                        {/* Minimal AMC badge */}
                        <div className="flex justify-center mb-7">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-md bg-[#1D5394] flex items-center justify-center">
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 14 14"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M7 1v12M1 7h12"
                                            stroke="white"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-[#1A2332] tracking-widest uppercase leading-none">
                                        AMC
                                    </p>
                                    <p className="text-[10px] text-[#8FA0B4] tracking-wide leading-tight mt-0.5">
                                        Art Medical Center
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="text-center mb-7">
                            <h1 className="text-2xl font-semibold text-[#1A2332] tracking-tight">
                                {t('admin.common.title')}
                            </h1>
                            <p className="text-sm text-[#5A6A7E] mt-1.5">
                                {isRegister
                                    ? t('admin.login.createAccount')
                                    : t('admin.login.signIn')}
                            </p>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {isRegister && (
                                <div>
                                    <label className="block text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">
                                        {t('admin.login.fullName')}
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required={isRegister}
                                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]/20 focus:border-[#1D5394] outline-none text-[#1A2332] placeholder-[#8FA0B4] text-sm"
                                        placeholder={t('admin.login.fullNamePlaceholder')}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">
                                    {t('admin.login.email')}
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]/20 focus:border-[#1D5394] outline-none text-[#1A2332] placeholder-[#8FA0B4] text-sm"
                                    placeholder={t('admin.login.emailPlaceholder', {
                                        defaultValue: 'Enter your admin email',
                                    })}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide mb-2">
                                    {t('admin.login.password')}
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]/20 focus:border-[#1D5394] outline-none text-[#1A2332] placeholder-[#8FA0B4] text-sm pr-12"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8FA0B4] hover:text-[#5A6A7E]"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            {!isRegister && requiresMfa && (
                                <div className="space-y-3 rounded-lg border border-[#DDE2E8] bg-[#F8FAFC] p-4">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                                            {useBackupCode
                                                ? t('admin.login.backupCode', 'Backup code')
                                                : t(
                                                      'admin.login.authenticatorCode',
                                                      'Authenticator code'
                                                  )}
                                        </label>
                                        <button
                                            type="button"
                                            className="text-xs font-medium text-[#1D5394] hover:text-[#174680]"
                                            onClick={() => {
                                                setUseBackupCode((prev) => !prev);
                                                setTotpCode('');
                                                setBackupCode('');
                                            }}
                                        >
                                            {useBackupCode
                                                ? t(
                                                      'admin.login.useAuthenticator',
                                                      'Use authenticator app'
                                                  )
                                                : t('admin.login.useBackup', 'Use backup code')}
                                        </button>
                                    </div>

                                    {!useBackupCode ? (
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            value={totpCode}
                                            onChange={(e) =>
                                                setTotpCode(e.target.value.replace(/\s+/g, ''))
                                            }
                                            required={requiresMfa && !useBackupCode}
                                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]/20 focus:border-[#1D5394] outline-none text-[#1A2332] placeholder-[#8FA0B4] text-sm"
                                            placeholder={t(
                                                'admin.login.authenticatorPlaceholder',
                                                '123456'
                                            )}
                                        />
                                    ) : (
                                        <input
                                            type="text"
                                            value={backupCode}
                                            onChange={(e) =>
                                                setBackupCode(e.target.value.toUpperCase())
                                            }
                                            required={requiresMfa && useBackupCode}
                                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]/20 focus:border-[#1D5394] outline-none text-[#1A2332] placeholder-[#8FA0B4] text-sm"
                                            placeholder={t(
                                                'admin.login.backupPlaceholder',
                                                'ABCDE-12345'
                                            )}
                                        />
                                    )}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 px-4 bg-[#1D5394] text-white text-sm font-semibold rounded-lg hover:bg-[#174680] focus:ring-4 focus:ring-[#1D5394]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <LogIn size={18} />
                                        {isRegister
                                            ? t('admin.login.register')
                                            : t('admin.login.login')}
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 text-center">
                            <button
                                onClick={() => {
                                    setIsRegister(!isRegister);
                                    setRequiresMfa(false);
                                    setUseBackupCode(false);
                                    setTotpCode('');
                                    setBackupCode('');
                                    setError('');
                                }}
                                className="text-[#1D5394] hover:text-[#174680] text-sm font-medium"
                            >
                                {isRegister
                                    ? t('admin.login.hasAccount')
                                    : t('admin.login.firstTime')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
