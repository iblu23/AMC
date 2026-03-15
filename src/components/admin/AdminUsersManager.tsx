import { useEffect, useState } from 'react';
import { AdminApiError, adminApi } from '../../services/adminApi';
import { runWebauthnAuthenticationCeremony } from '../../lib/webauthnClient';
import type { PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import {
    AlertCircle,
    Check,
    Eye,
    LogOut,
    Mail,
    Shield,
    ShieldCheck,
    ShieldOff,
    Trash2,
} from 'lucide-react';

type AdminUserRecord = {
    id: number;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    twoFactorEnabled: boolean;
    isEmailVerified: boolean;
    emailVerifiedAt: string | null;
    lastLogin: string | null;
    createdAt: string;
};

type AdminUserSessionOverview = {
    userId: number;
    totalSessions: number;
    activeSessions: number;
    expiredSessions: number;
    revokedSessions: number;
    latestSessionCreatedAt: string | null;
    latestSessionActivityAt: string | null;
    recentTerminationEvents: Array<{
        id: number;
        eventType: string;
        status: 'success' | 'failure' | 'warning';
        requestId: string | null;
        ipAddress: string | null;
        occurredAt: string;
        actorUserId: number | null;
        actorEmail: string | null;
        targetUserId: number | null;
        terminatedSessions: number;
        activeSessionsBefore: number | null;
        activeSessionsAfter: number | null;
    }>;
    sessions: Array<{
        id: number;
        status: 'active' | 'expired' | 'revoked';
        ipAddress: string | null;
        userAgent: string | null;
        deviceFingerprint: string | null;
        expiresAt: string;
        revokedAt: string | null;
        lastRotatedAt: string | null;
        createdAt: string | null;
    }>;
};

export default function AdminUsersManager() {
    const [users, setUsers] = useState<AdminUserRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'admin' | 'staff'>('staff');
    const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
    const [sessionOverviews, setSessionOverviews] = useState<
        Record<number, AdminUserSessionOverview>
    >({});
    const [sessionsLoadingUserId, setSessionsLoadingUserId] = useState<number | null>(null);
    const [resendingVerificationUserId, setResendingVerificationUserId] = useState<number | null>(
        null
    );

    const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;
    const selectedUserOverview = selectedUser ? sessionOverviews[selectedUser.id] : null;

    const loadUsers = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await adminApi.getAdminUsers();
            setUsers(response.data ?? []);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Nie udało się pobrać listy użytkowników'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadUsers();
    }, []);

    const getStepUpToken = async (operation: string): Promise<string | undefined> => {
        try {
            const statusResponse = await adminApi.getTwoFactorStatus();
            if (!statusResponse.data?.webauthnEnabled) {
                return undefined;
            }

            const optionsResponse = await adminApi.beginWebauthnAuthentication(operation);
            if (!optionsResponse.data) {
                throw new Error('Nie udało się rozpocząć weryfikacji kluczem sprzętowym');
            }

            const assertion = await runWebauthnAuthenticationCeremony(
                optionsResponse.data.options as unknown as PublicKeyCredentialRequestOptionsJSON
            );

            const verifyResponse = await adminApi.finishWebauthnAuthentication({
                challengeId: optionsResponse.data.challengeId,
                credential: assertion,
            });

            return verifyResponse.data?.privilegedMfaToken;
        } catch (err) {
            if (err instanceof Error) {
                throw new Error(`Weryfikacja kluczem sprzętowym nie powiodła się: ${err.message}`);
            }
            throw new Error('Weryfikacja kluczem sprzętowym nie powiodła się');
        }
    };

    const handleCreateUser = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            const privilegedMfaToken = await getStepUpToken('admin.user.register');

            await adminApi.createAdminUser({
                name: name.trim(),
                email: email.trim(),
                password,
                role,
                privilegedMfaToken,
            });

            setSuccess('Użytkownik został utworzony');
            setName('');
            setEmail('');
            setPassword('');
            setRole('staff');
            await loadUsers();
        } catch (err) {
            if (err instanceof AdminApiError && err.code === 'STEP_UP_REQUIRED') {
                setError('Ta operacja wymaga weryfikacji kluczem sprzętowym (FIDO2/WebAuthn).');
            } else {
                setError(err instanceof Error ? err.message : 'Nie udało się utworzyć użytkownika');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteUser = async (userId: number, userName: string) => {
        if (!confirm(`Czy na pewno chcesz usunąć użytkownika "${userName}"?`)) {
            return;
        }

        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            const privilegedMfaToken = await getStepUpToken('admin.user.delete');

            await adminApi.deleteAdminUser(userId, privilegedMfaToken);

            setSuccess('Użytkownik został usunięty');
            await loadUsers();
        } catch (err) {
            if (err instanceof AdminApiError && err.code === 'STEP_UP_REQUIRED') {
                setError('Ta operacja wymaga weryfikacji kluczem sprzętowym (FIDO2/WebAuthn).');
            } else {
                setError(err instanceof Error ? err.message : 'Nie udało się usunąć użytkownika');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const loadUserSessionOverview = async (userId: number) => {
        setSessionsLoadingUserId(userId);

        try {
            const response = await adminApi.getAdminUserSessionOverview(userId);
            const overview = response.data;
            if (overview) {
                setSessionOverviews((previous) => ({
                    ...previous,
                    [userId]: overview,
                }));
            }
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Nie udało się pobrać informacji o sesjach'
            );
        } finally {
            setSessionsLoadingUserId((current) => (current === userId ? null : current));
        }
    };

    const handleToggleDetails = async (userId: number) => {
        if (selectedUserId === userId) {
            setSelectedUserId(null);
            return;
        }

        setError('');
        setSuccess('');
        setSelectedUserId(userId);

        if (!sessionOverviews[userId]) {
            await loadUserSessionOverview(userId);
        }
    };

    const handleTerminateUserSessions = async (user: AdminUserRecord) => {
        setError('');
        setSuccess('');

        try {
            let overview: AdminUserSessionOverview | null = sessionOverviews[user.id] ?? null;
            if (!overview) {
                const overviewResponse = await adminApi.getAdminUserSessionOverview(user.id);
                const fetchedOverview = overviewResponse.data;
                if (fetchedOverview) {
                    overview = fetchedOverview;
                    setSessionOverviews((previous) => ({
                        ...previous,
                        [user.id]: fetchedOverview,
                    }));
                }
            }

            const activeSessions = overview?.activeSessions ?? 0;
            const expiredSessions = overview?.expiredSessions ?? 0;
            const revokedSessions = overview?.revokedSessions ?? 0;

            const confirmed = confirm(
                `Czy na pewno chcesz wylogować użytkownika "${user.name}" ze wszystkich aktywnych sesji?\n\nAktywne sesje: ${activeSessions}\nWygasłe sesje: ${expiredSessions}\nJuż unieważnione sesje: ${revokedSessions}\n\nTa operacja natychmiast unieważni tokeny odświeżania na wszystkich urządzeniach i platformach.`
            );

            if (!confirmed) {
                return;
            }

            setSubmitting(true);
            const privilegedMfaToken = await getStepUpToken('admin.user.sessions.terminate');
            const response = await adminApi.terminateAdminUserSessions(user.id, privilegedMfaToken);
            const terminationResult = response.data;

            if (!terminationResult) {
                throw new Error('Brak odpowiedzi z serwera podczas unieważniania sesji');
            }

            setSessionOverviews((previous) => ({
                ...previous,
                [user.id]: terminationResult.overview,
            }));

            if (terminationResult.terminatedSessions > 0) {
                setSuccess(
                    `Sesje użytkownika "${user.name}" zostały unieważnione (${terminationResult.terminatedSessions})`
                );
            } else {
                setSuccess(`Użytkownik "${user.name}" nie miał aktywnych sesji do unieważnienia`);
            }
        } catch (err) {
            if (err instanceof AdminApiError && err.code === 'STEP_UP_REQUIRED') {
                setError('Ta operacja wymaga weryfikacji kluczem sprzętowym (FIDO2/WebAuthn).');
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Nie udało się unieważnić sesji użytkownika'
                );
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleResendVerification = async (user: AdminUserRecord) => {
        setError('');
        setSuccess('');
        setResendingVerificationUserId(user.id);

        try {
            const response = await adminApi.resendAdminEmailVerification(user.email);
            const message =
                response.data?.message ??
                `Wiadomość weryfikacyjna została ponownie wysłana do ${user.email}`;
            setSuccess(message);
            await loadUsers();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się ponownie wysłać e-maila weryfikacyjnego'
            );
        } finally {
            setResendingVerificationUserId((current) => (current === user.id ? null : current));
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-[#1A2332] mb-1">
                    Użytkownicy administracyjni
                </h2>
                <p className="text-[#5A6A7E]">
                    Dedykowane zarządzanie kontami admin/staff z wymuszeniem weryfikacji kluczem
                    sprzętowym dla operacji uprzywilejowanych.
                </p>
            </div>

            {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700">
                    <AlertCircle size={20} />
                    <span>{error}</span>
                </div>
            )}

            {success && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 text-green-700">
                    <Check size={20} />
                    <span>{success}</span>
                </div>
            )}

            <div className="bg-white border border-[#E8ECF0] rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4 text-[#1A2332]">
                    <Shield size={18} className="text-[#1D5394]" />
                    <h3 className="text-lg font-semibold">Utwórz konto</h3>
                </div>

                <form onSubmit={handleCreateUser} className="grid gap-4 md:grid-cols-2">
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        placeholder="Imię i nazwisko"
                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                    />
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="Adres e-mail"
                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                    />
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={12}
                        placeholder="Hasło (min. 12 znaków)"
                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                    />
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as 'admin' | 'staff')}
                        className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                    >
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                    </select>

                    <div className="md:col-span-2">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2.5 rounded-lg bg-[#1D5394] text-white font-medium hover:bg-[#174680] disabled:opacity-50"
                        >
                            {submitting ? 'Tworzenie...' : 'Utwórz użytkownika'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="bg-white border border-[#E8ECF0] rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-[#1A2332]">Lista kont</h3>
                    <button
                        type="button"
                        onClick={() => void loadUsers()}
                        className="text-sm text-[#1D5394] hover:text-[#174680]"
                    >
                        Odśwież
                    </button>
                </div>

                {loading ? (
                    <p className="text-[#5A6A7E]">Ładowanie...</p>
                ) : users.length === 0 ? (
                    <p className="text-[#5A6A7E]">Brak kont.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0]">
                                    <th className="py-2 pr-3">Nazwa</th>
                                    <th className="py-2 pr-3">E-mail</th>
                                    <th className="py-2 pr-3">Rola</th>
                                    <th className="py-2 pr-3">Status</th>
                                    <th className="py-2 pr-3">2FA</th>
                                    <th className="py-2 pr-3">E-mail</th>
                                    <th className="py-2 pr-3">Ostatnie logowanie</th>
                                    <th className="py-2 pr-3">Akcje</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="border-b border-[#F0F2F5] text-[#1A2332]"
                                    >
                                        <td className="py-2 pr-3">{user.name}</td>
                                        <td className="py-2 pr-3">{user.email}</td>
                                        <td className="py-2 pr-3">{user.role}</td>
                                        <td className="py-2 pr-3">
                                            {user.isActive ? 'Aktywne' : 'Nieaktywne'}
                                        </td>
                                        <td className="py-2 pr-3">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                                    user.twoFactorEnabled
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                        : 'border-amber-200 bg-amber-50 text-amber-700'
                                                }`}
                                            >
                                                {user.twoFactorEnabled ? (
                                                    <ShieldCheck size={14} />
                                                ) : (
                                                    <ShieldOff size={14} />
                                                )}
                                                {user.twoFactorEnabled
                                                    ? '2FA aktywne'
                                                    : '2FA wyłączone'}
                                            </span>
                                        </td>
                                        <td className="py-2 pr-3">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                                    user.isEmailVerified
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                        : 'border-amber-200 bg-amber-50 text-amber-700'
                                                }`}
                                            >
                                                {user.isEmailVerified
                                                    ? 'Zweryfikowany'
                                                    : 'Niezweryfikowany'}
                                            </span>
                                        </td>
                                        <td className="py-2 pr-3">
                                            {user.lastLogin
                                                ? new Date(user.lastLogin).toLocaleString()
                                                : 'Brak'}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {!user.isEmailVerified &&
                                                user.role !== 'superadmin' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleResendVerification(user)
                                                        }
                                                        disabled={
                                                            submitting ||
                                                            resendingVerificationUserId === user.id
                                                        }
                                                        className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Wyślij ponownie e-mail weryfikacyjny"
                                                    >
                                                        <Mail size={18} />
                                                    </button>
                                                )}
                                            <button
                                                type="button"
                                                onClick={() => void handleToggleDetails(user.id)}
                                                disabled={submitting}
                                                className="p-2 text-[#1D5394] hover:text-[#174680] hover:bg-[#EFF5FC] rounded-lg transition-colors"
                                                title="Pokaż szczegóły użytkownika i sesji"
                                            >
                                                <Eye size={18} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleTerminateUserSessions(user)
                                                }
                                                disabled={submitting}
                                                className="p-2 text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors"
                                                title="Wyloguj użytkownika ze wszystkich aktywnych sesji na urządzeniach i platformach"
                                            >
                                                <LogOut size={18} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteUser(user.id, user.name)}
                                                disabled={submitting}
                                                className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Usuń użytkownika"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedUser && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div>
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                Szczegóły użytkownika: {selectedUser.name}
                            </h3>
                            <p className="text-sm text-[#5A6A7E]">
                                {selectedUser.email} • rola: {selectedUser.role}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => void loadUserSessionOverview(selectedUser.id)}
                                disabled={submitting || sessionsLoadingUserId === selectedUser.id}
                                className="px-3 py-2 text-sm rounded-lg border border-[#DDE2E8] text-[#1D5394] hover:bg-[#F7FAFF] disabled:opacity-50"
                            >
                                {sessionsLoadingUserId === selectedUser.id
                                    ? 'Odświeżanie...'
                                    : 'Odśwież sesje'}
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleTerminateUserSessions(selectedUser)}
                                disabled={submitting}
                                className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50"
                                title="Wyloguj ze wszystkich sesji użytkownika"
                            >
                                <LogOut size={16} />
                                Wyloguj ze wszystkich sesji
                            </button>
                        </div>
                    </div>

                    {selectedUserOverview ? (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                <div className="rounded-lg border border-[#E8ECF0] p-3">
                                    <p className="text-[#5A6A7E]">Aktywne</p>
                                    <p className="text-lg font-semibold text-[#1A2332]">
                                        {selectedUserOverview.activeSessions}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-[#E8ECF0] p-3">
                                    <p className="text-[#5A6A7E]">Wygasłe</p>
                                    <p className="text-lg font-semibold text-[#1A2332]">
                                        {selectedUserOverview.expiredSessions}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-[#E8ECF0] p-3">
                                    <p className="text-[#5A6A7E]">Unieważnione</p>
                                    <p className="text-lg font-semibold text-[#1A2332]">
                                        {selectedUserOverview.revokedSessions}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-[#E8ECF0] p-3">
                                    <p className="text-[#5A6A7E]">Łącznie</p>
                                    <p className="text-lg font-semibold text-[#1A2332]">
                                        {selectedUserOverview.totalSessions}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="text-sm font-semibold text-[#1A2332]">
                                    Sesje na urządzeniach i platformach
                                </h4>
                                {selectedUserOverview.sessions.length === 0 ? (
                                    <p className="text-sm text-[#5A6A7E]">
                                        Brak zarejestrowanych sesji.
                                    </p>
                                ) : (
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {selectedUserOverview.sessions.map((session) => (
                                            <div
                                                key={session.id}
                                                className="rounded-lg border border-[#E8ECF0] p-3 text-sm"
                                            >
                                                <p className="font-medium text-[#1A2332]">
                                                    Sesja #{session.id} • status: {session.status}
                                                </p>
                                                <p className="text-[#5A6A7E]">
                                                    IP: {session.ipAddress ?? 'nieznane'}
                                                </p>
                                                <p
                                                    className="text-[#5A6A7E] truncate"
                                                    title={session.userAgent ?? undefined}
                                                >
                                                    Urządzenie: {session.userAgent ?? 'nieznane'}
                                                </p>
                                                <p className="text-[#5A6A7E]">
                                                    Wygasa:{' '}
                                                    {new Date(session.expiresAt).toLocaleString()}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h4 className="text-sm font-semibold text-[#1A2332]">
                                    Historia zdalnego wylogowania
                                </h4>
                                {selectedUserOverview.recentTerminationEvents.length === 0 ? (
                                    <p className="text-sm text-[#5A6A7E]">
                                        Brak operacji zdalnego wylogowania.
                                    </p>
                                ) : (
                                    <div className="space-y-2 max-h-56 overflow-y-auto">
                                        {selectedUserOverview.recentTerminationEvents.map(
                                            (event) => (
                                                <div
                                                    key={event.id}
                                                    className="rounded-lg border border-[#E8ECF0] p-3 text-sm"
                                                >
                                                    <p className="font-medium text-[#1A2332]">
                                                        {event.terminatedSessions > 0
                                                            ? `Unieważniono sesje: ${event.terminatedSessions}`
                                                            : 'Brak aktywnych sesji do unieważnienia'}
                                                    </p>
                                                    <p className="text-[#5A6A7E]">
                                                        Kto: {event.actorEmail ?? 'nieznany admin'}
                                                    </p>
                                                    <p className="text-[#5A6A7E]">
                                                        Kiedy:{' '}
                                                        {new Date(
                                                            event.occurredAt
                                                        ).toLocaleString()}
                                                    </p>
                                                    <p className="text-[#5A6A7E]">
                                                        IP: {event.ipAddress ?? 'nieznane'}
                                                    </p>
                                                    <p className="text-[#5A6A7E]">
                                                        Aktywne przed/po:{' '}
                                                        {event.activeSessionsBefore ?? '-'}
                                                        {' / '}
                                                        {event.activeSessionsAfter ?? '-'}
                                                    </p>
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : sessionsLoadingUserId === selectedUser.id ? (
                        <p className="text-sm text-[#5A6A7E]">Ładowanie szczegółów sesji...</p>
                    ) : (
                        <p className="text-sm text-[#5A6A7E]">
                            Kliknij „Odśwież sesje”, aby pobrać aktualny stan sesji użytkownika.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
