import { useEffect, useState } from 'react';
import { AdminApiError, adminApi } from '../../services/adminApi';
import { runWebauthnAuthenticationCeremony } from '../../lib/webauthnClient';
import type { PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { AlertCircle, Check, Shield, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';

type AdminUserRecord = {
    id: number;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    twoFactorEnabled: boolean;
    lastLogin: string | null;
    createdAt: string;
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

    const getStepUpToken = async (): Promise<string | undefined> => {
        try {
            const statusResponse = await adminApi.getTwoFactorStatus();
            if (!statusResponse.data?.webauthnEnabled) {
                return undefined;
            }

            const optionsResponse =
                await adminApi.beginWebauthnAuthentication('admin.user.register');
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
            const privilegedMfaToken = await getStepUpToken();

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
            const privilegedMfaToken = await getStepUpToken();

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
                                            {user.lastLogin
                                                ? new Date(user.lastLogin).toLocaleString()
                                                : 'Brak'}
                                        </td>
                                        <td className="py-2 pr-3">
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
        </div>
    );
}
