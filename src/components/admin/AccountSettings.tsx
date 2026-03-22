import { useEffect, useState } from 'react';
import Image from 'next/image';
import { adminApi } from '../../services/adminApi';
import { Lock, Shield, KeyRound } from 'lucide-react';
import AdminStatusPanel from './AdminStatusPanel';
import {
    runWebauthnAuthenticationCeremony,
    runWebauthnRegistrationCeremony,
} from '../../lib/webauthnClient';
import type {
    PublicKeyCredentialCreationOptionsJSON,
    PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';

export default function AccountSettings() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [twoFactorLoading, setTwoFactorLoading] = useState(false);
    const [twoFactorError, setTwoFactorError] = useState('');
    const [twoFactorSuccess, setTwoFactorSuccess] = useState('');
    const [twoFactorSetup, setTwoFactorSetup] = useState<{
        qrCodeDataUrl: string;
        backupCodes: string[];
        otpAuthUrl: string;
    } | null>(null);
    const [verificationCode, setVerificationCode] = useState('');
    const [mfaActionCode, setMfaActionCode] = useState('');
    const [mfaActionBackupCode, setMfaActionBackupCode] = useState('');
    const [useBackupForAction, setUseBackupForAction] = useState(false);
    const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
    const [twoFactorStatus, setTwoFactorStatus] = useState<{
        enabled: boolean;
        setupPending: boolean;
        webauthnEnabled: boolean;
        hardwareKeys: number;
    } | null>(null);
    const [webauthnLoading, setWebauthnLoading] = useState(false);
    const [webauthnNickname, setWebauthnNickname] = useState('');
    const [webauthnCredentials, setWebauthnCredentials] = useState<
        Array<{
            id: number;
            credentialId: string;
            nickname: string | null;
            aaguid: string | null;
            attestationFormat: string;
            deviceType: string;
            backedUp: boolean;
            transports: string[];
            createdAt: string;
            lastUsedAt: string | null;
        }>
    >([]);

    const refreshTwoFactorStatus = async () => {
        try {
            const response = await adminApi.getTwoFactorStatus();
            if (response.data) {
                setTwoFactorStatus(response.data);
            }
        } catch {
            setTwoFactorStatus(null);
        }
    };

    const refreshWebauthnCredentials = async () => {
        try {
            const response = await adminApi.listWebauthnCredentials();
            setWebauthnCredentials(response.data ?? []);
        } catch {
            setWebauthnCredentials([]);
        }
    };

    const refreshSecurityState = async () => {
        await Promise.all([refreshTwoFactorStatus(), refreshWebauthnCredentials()]);
    };

    useEffect(() => {
        void refreshSecurityState();
    }, []);

    const getPrivilegedMfaToken = async (operation: string): Promise<string | undefined> => {
        if (!twoFactorStatus?.webauthnEnabled) {
            return undefined;
        }

        const optionsResponse = await adminApi.beginWebauthnAuthentication(operation);
        if (!optionsResponse.data) {
            throw new Error('Nie udało się rozpocząć weryfikacji kluczem sprzętowym');
        }

        const assertion = await runWebauthnAuthenticationCeremony(
            optionsResponse.data.options as unknown as PublicKeyCredentialRequestOptionsJSON
        );

        const verificationResponse = await adminApi.finishWebauthnAuthentication({
            challengeId: optionsResponse.data.challengeId,
            credential: assertion,
        });

        const token = verificationResponse.data?.privilegedMfaToken;
        if (!token) {
            throw new Error('Nie udało się uzyskać tokenu weryfikacji klucza sprzętowego');
        }

        return token;
    };

    const registerHardwareKey = async () => {
        setTwoFactorError('');
        setTwoFactorSuccess('');
        setWebauthnLoading(true);

        try {
            const optionsResponse = await adminApi.beginWebauthnRegistration({
                nickname: webauthnNickname.trim() || undefined,
            });

            if (!optionsResponse.data) {
                throw new Error('Nie udało się rozpocząć rejestracji klucza sprzętowego');
            }

            const attestation = await runWebauthnRegistrationCeremony(
                optionsResponse.data.options as unknown as PublicKeyCredentialCreationOptionsJSON
            );

            await adminApi.finishWebauthnRegistration({
                challengeId: optionsResponse.data.challengeId,
                credential: attestation,
            });

            setWebauthnNickname('');
            setTwoFactorSuccess('Klucz sprzętowy został zarejestrowany');
            await refreshSecurityState();
        } catch (err) {
            setTwoFactorError(
                err instanceof Error
                    ? err.message
                    : 'Rejestracja klucza sprzętowego nie powiodła się'
            );
        } finally {
            setWebauthnLoading(false);
        }
    };

    const revokeHardwareKey = async (credentialId: number) => {
        setTwoFactorError('');
        setTwoFactorSuccess('');
        setWebauthnLoading(true);

        try {
            const privilegedMfaToken = await getPrivilegedMfaToken(
                'admin.webauthn.credential.revoke'
            );

            if (!privilegedMfaToken) {
                throw new Error('Weryfikacja kluczem sprzętowym jest wymagana');
            }

            await adminApi.revokeWebauthnCredential({
                credentialId,
                privilegedMfaToken,
                replacementCode: !useBackupForAction ? mfaActionCode.trim() : undefined,
                replacementBackupCode: useBackupForAction ? mfaActionBackupCode.trim() : undefined,
            });

            setTwoFactorSuccess('Klucz sprzętowy został unieważniony');
            await refreshSecurityState();
        } catch (err) {
            setTwoFactorError(
                err instanceof Error ? err.message : 'Nie udało się unieważnić klucza sprzętowego'
            );
        } finally {
            setWebauthnLoading(false);
        }
    };

    const validate = (): string | null => {
        if (!currentPassword) return 'Podaj aktualne hasło';
        if (newPassword.length < 12) return 'Nowe hasło musi mieć co najmniej 12 znaków';
        if (newPassword !== confirmPassword) return 'Hasła nie pasują do siebie';
        if (currentPassword === newPassword) return 'Nowe hasło musi być inne od obecnego';
        return null;
    };

    const startTwoFactorSetup = async () => {
        setTwoFactorError('');
        setTwoFactorSuccess('');
        setTwoFactorLoading(true);

        try {
            const response = await adminApi.setupTwoFactor();
            if (!response.data) {
                throw new Error('Nie udało się pobrać konfiguracji 2FA');
            }

            setTwoFactorSetup({
                qrCodeDataUrl: response.data.qrCodeDataUrl,
                backupCodes: response.data.backupCodes,
                otpAuthUrl: response.data.otpAuthUrl,
            });
        } catch (err) {
            setTwoFactorError(
                err instanceof Error ? err.message : 'Nie udało się rozpocząć konfiguracji 2FA'
            );
        } finally {
            setTwoFactorLoading(false);
        }
    };

    const verifyTwoFactorSetup = async (e: React.FormEvent) => {
        e.preventDefault();
        setTwoFactorError('');
        setTwoFactorSuccess('');

        if (!verificationCode.trim()) {
            setTwoFactorError('Podaj kod z aplikacji uwierzytelniającej');
            return;
        }

        setTwoFactorLoading(true);
        try {
            await adminApi.verifyTwoFactor(verificationCode.trim());
            setTwoFactorSuccess('Uwierzytelnianie dwuskładnikowe zostało włączone');
            setVerificationCode('');
            setTwoFactorSetup(null);
            await refreshSecurityState();
        } catch (err) {
            setTwoFactorError(
                err instanceof Error ? err.message : 'Weryfikacja kodu 2FA nie powiodła się'
            );
        } finally {
            setTwoFactorLoading(false);
        }
    };

    const getMfaActionPayload = () => {
        if (useBackupForAction) {
            return {
                backupCode: mfaActionBackupCode.trim(),
            };
        }

        return {
            code: mfaActionCode.trim(),
        };
    };

    const validateMfaActionInput = (): string | null => {
        if (useBackupForAction && !mfaActionBackupCode.trim()) {
            return 'Podaj kod zapasowy';
        }

        if (!useBackupForAction && !mfaActionCode.trim()) {
            return 'Podaj kod z aplikacji uwierzytelniającej';
        }

        return null;
    };

    const regenerateRecoveryCodes = async () => {
        setTwoFactorError('');
        setTwoFactorSuccess('');

        const validationError = validateMfaActionInput();
        if (validationError) {
            setTwoFactorError(validationError);
            return;
        }

        setTwoFactorLoading(true);
        try {
            const privilegedMfaToken = await getPrivilegedMfaToken(
                'admin.mfa.recovery_codes.regenerate'
            );

            const response = await adminApi.regenerateTwoFactorRecoveryCodes({
                ...getMfaActionPayload(),
                privilegedMfaToken,
            });
            if (!response.data?.backupCodes?.length) {
                throw new Error('Nie udało się wygenerować nowych kodów zapasowych');
            }

            setRecoveryCodes(response.data.backupCodes);
            setMfaActionCode('');
            setMfaActionBackupCode('');
            setTwoFactorSuccess('Wygenerowano nowe kody zapasowe');
            await refreshSecurityState();
        } catch (err) {
            setTwoFactorError(
                err instanceof Error ? err.message : 'Nie udało się wygenerować kodów zapasowych'
            );
        } finally {
            setTwoFactorLoading(false);
        }
    };

    const disableTwoFactor = async () => {
        setTwoFactorError('');
        setTwoFactorSuccess('');

        const validationError = validateMfaActionInput();
        if (validationError) {
            setTwoFactorError(validationError);
            return;
        }

        setTwoFactorLoading(true);
        try {
            const privilegedMfaToken = await getPrivilegedMfaToken('admin.mfa.disable');

            await adminApi.disableTwoFactor({
                ...getMfaActionPayload(),
                privilegedMfaToken,
            });
            setTwoFactorSetup(null);
            setRecoveryCodes(null);
            setMfaActionCode('');
            setMfaActionBackupCode('');
            setTwoFactorSuccess('Uwierzytelnianie dwuskładnikowe zostało wyłączone');
            await refreshSecurityState();
        } catch (err) {
            setTwoFactorError(
                err instanceof Error ? err.message : 'Nie udało się wyłączyć uwierzytelniania 2FA'
            );
        } finally {
            setTwoFactorLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess(false);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        try {
            await adminApi.changePassword(currentPassword, newPassword);
            setSuccess(true);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Nie udało się zmienić hasła');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-xl">
            <h2 className="text-2xl font-bold text-[#1A2332] mb-1">Ustawienia konta</h2>
            <p className="text-[#5A6A7E] mb-6">
                Zmień swoje hasło dostępu do panelu administracyjnego
            </p>

            {success && (
                <AdminStatusPanel
                    status="success"
                    message="Hasło zostało zmienione pomyślnie"
                    title="Hasło zaktualizowane"
                    className="mb-6"
                />
            )}

            {error && (
                <AdminStatusPanel
                    status="error"
                    message={error}
                    title="Nie udało się zmienić hasła"
                    className="mb-6"
                />
            )}

            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-lg bg-[#EAF1FB] flex items-center justify-center">
                        <Lock size={20} className="text-[#1D5394]" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#1A2332]">Zmiana hasła</h3>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Aktualne hasło
                        </label>
                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                            placeholder="••••••••"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Nowe hasło
                        </label>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                            minLength={12}
                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                            placeholder="Min. 12 znaków"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Potwierdź nowe hasło
                        </label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                            placeholder="Powtórz nowe hasło"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 px-4 bg-[#1D5394] text-white font-medium rounded-lg hover:bg-[#174680] focus:ring-4 focus:ring-[#1D5394]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <Lock size={18} />
                                Zmień hasło
                            </>
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-6 bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] p-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-[#EAF1FB] flex items-center justify-center">
                        <Shield size={20} className="text-[#1D5394]" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#1A2332]">Uwierzytelnianie 2FA</h3>
                    {twoFactorStatus?.enabled ? (
                        <span className="ml-auto inline-flex items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                            Włączone
                        </span>
                    ) : twoFactorStatus?.setupPending ? (
                        <span className="ml-auto inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            Oczekuje weryfikacji
                        </span>
                    ) : (
                        <span className="ml-auto inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            Wyłączone
                        </span>
                    )}
                </div>

                <p className="text-sm text-[#5A6A7E] mb-5">
                    Zwiększ bezpieczeństwo konta przez wymaganie kodu z aplikacji uwierzytelniającej
                    przy logowaniu.
                </p>

                {twoFactorError && (
                    <AdminStatusPanel
                        status="error"
                        message={twoFactorError}
                        title="2FA wymaga uwagi"
                        className="mb-4"
                    />
                )}

                {twoFactorSuccess && (
                    <AdminStatusPanel
                        status="success"
                        message={twoFactorSuccess}
                        title="2FA zaktualizowane"
                        className="mb-4"
                    />
                )}

                {!twoFactorSetup ? (
                    <button
                        type="button"
                        onClick={startTwoFactorSetup}
                        disabled={twoFactorLoading}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1D5394] text-white font-medium rounded-lg hover:bg-[#174680] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {twoFactorLoading ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <KeyRound size={16} />
                                {twoFactorStatus?.enabled
                                    ? 'Skonfiguruj ponownie 2FA'
                                    : 'Rozpocznij konfigurację 2FA'}
                            </>
                        )}
                    </button>
                ) : (
                    <div className="space-y-5">
                        <div className="rounded-lg border border-[#DDE2E8] p-4 bg-[#F8FAFC]">
                            <p className="text-sm text-[#5A6A7E] mb-3">
                                Zeskanuj kod QR w aplikacji (Google Authenticator, 1Password,
                                Authy).
                            </p>
                            <Image
                                src={twoFactorSetup.qrCodeDataUrl}
                                alt="Kod QR do konfiguracji 2FA"
                                width={192}
                                height={192}
                                unoptimized
                                className="w-48 h-48 border border-[#DDE2E8] rounded-lg bg-white p-2"
                            />
                            <p className="text-xs text-[#8FA0B4] mt-3 break-all">
                                Jeśli QR nie działa, użyj ręcznie: {twoFactorSetup.otpAuthUrl}
                            </p>
                        </div>

                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-sm text-amber-800 font-medium mb-2">
                                Zapisz kody zapasowe w bezpiecznym miejscu:
                            </p>
                            <ul className="grid grid-cols-2 gap-2 text-sm text-amber-900">
                                {twoFactorSetup.backupCodes.map((code) => (
                                    <li key={code} className="font-mono">
                                        {code}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <form onSubmit={verifyTwoFactorSetup} className="space-y-3">
                            <label className="block text-sm font-medium text-[#5A6A7E]">
                                Kod weryfikacyjny z aplikacji
                            </label>
                            <input
                                type="text"
                                value={verificationCode}
                                onChange={(e) =>
                                    setVerificationCode(e.target.value.replace(/\s+/g, ''))
                                }
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                                placeholder="123456"
                                required
                            />
                            <div className="flex gap-3">
                                <button
                                    type="submit"
                                    disabled={twoFactorLoading}
                                    className="px-4 py-2.5 bg-[#1D5394] text-white font-medium rounded-lg hover:bg-[#174680] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Potwierdź i włącz 2FA
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTwoFactorSetup(null);
                                        setVerificationCode('');
                                        setTwoFactorError('');
                                    }}
                                    className="px-4 py-2.5 border border-[#DDE2E8] text-[#5A6A7E] rounded-lg hover:bg-[#F8FAFC]"
                                >
                                    Anuluj
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {!twoFactorSetup && twoFactorStatus?.enabled && (
                    <div className="mt-5 border-t border-[#E8ECF0] pt-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-[#1A2332]">
                                Zarządzanie aktywnym 2FA
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setUseBackupForAction((prev) => !prev);
                                    setMfaActionCode('');
                                    setMfaActionBackupCode('');
                                }}
                                className="text-xs font-medium text-[#1D5394] hover:text-[#174680]"
                            >
                                {useBackupForAction
                                    ? 'Użyj kodu z aplikacji'
                                    : 'Użyj kodu zapasowego'}
                            </button>
                        </div>

                        {!useBackupForAction ? (
                            <input
                                type="text"
                                value={mfaActionCode}
                                onChange={(e) =>
                                    setMfaActionCode(e.target.value.replace(/\s+/g, ''))
                                }
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                                placeholder="Kod z aplikacji (np. 123456)"
                            />
                        ) : (
                            <input
                                type="text"
                                value={mfaActionBackupCode}
                                onChange={(e) =>
                                    setMfaActionBackupCode(e.target.value.toUpperCase())
                                }
                                className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                                placeholder="Kod zapasowy (np. ABCDE-12345)"
                            />
                        )}

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={regenerateRecoveryCodes}
                                disabled={twoFactorLoading}
                                className="px-4 py-2.5 bg-[#1D5394] text-white font-medium rounded-lg hover:bg-[#174680] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Wygeneruj nowe kody zapasowe
                            </button>
                            <button
                                type="button"
                                onClick={disableTwoFactor}
                                disabled={twoFactorLoading}
                                className="px-4 py-2.5 border border-red-300 text-red-700 font-medium rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Wyłącz 2FA
                            </button>
                        </div>

                        {recoveryCodes && (
                            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                                <p className="text-sm text-amber-800 font-medium mb-2">
                                    Nowe kody zapasowe (zapisz je teraz):
                                </p>
                                <ul className="grid grid-cols-2 gap-2 text-sm text-amber-900">
                                    {recoveryCodes.map((code) => (
                                        <li key={code} className="font-mono">
                                            {code}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="mt-6 bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] p-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-[#EAF1FB] flex items-center justify-center">
                        <KeyRound size={20} className="text-[#1D5394]" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#1A2332]">Klucze sprzętowe FIDO2</h3>
                    <span className="ml-auto inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        {twoFactorStatus?.hardwareKeys ?? 0} aktywnych
                    </span>
                </div>

                <p className="text-sm text-[#5A6A7E] mb-5">
                    Rejestruj i zarządzaj kluczami sprzętowymi WebAuthn (np. YubiKey, Titan, FIDO2).
                </p>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                            Nazwa klucza (opcjonalnie)
                        </label>
                        <input
                            type="text"
                            value={webauthnNickname}
                            onChange={(e) => setWebauthnNickname(e.target.value)}
                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                            placeholder="np. YubiKey USB-C"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={registerHardwareKey}
                        disabled={webauthnLoading}
                        className="px-4 py-2.5 bg-[#1D5394] text-white font-medium rounded-lg hover:bg-[#174680] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {webauthnLoading ? 'Rejestrowanie...' : 'Dodaj klucz sprzętowy'}
                    </button>
                </div>

                <div className="mt-5 space-y-3">
                    {webauthnCredentials.length === 0 ? (
                        <p className="text-sm text-[#5A6A7E]">
                            Brak zarejestrowanych kluczy sprzętowych.
                        </p>
                    ) : (
                        webauthnCredentials.map((credential) => (
                            <div
                                key={credential.id}
                                className="rounded-lg border border-[#E8ECF0] p-4 flex flex-wrap items-center gap-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-[#1A2332]">
                                        {credential.nickname || 'Klucz sprzętowy'}
                                    </p>
                                    <p className="text-xs text-[#5A6A7E] mt-1 truncate">
                                        ID: {credential.credentialId}
                                    </p>
                                    <p className="text-xs text-[#8FA0B4] mt-1">
                                        Utworzono: {new Date(credential.createdAt).toLocaleString()}
                                        {credential.lastUsedAt
                                            ? ` • Ostatnie użycie: ${new Date(credential.lastUsedAt).toLocaleString()}`
                                            : ''}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => revokeHardwareKey(credential.id)}
                                    disabled={webauthnLoading}
                                    className="px-3 py-2 border border-red-300 text-red-700 text-sm font-medium rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Unieważnij
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
