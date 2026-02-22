import { useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { Lock, Check, AlertCircle } from 'lucide-react';

export default function AccountSettings() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const validate = (): string | null => {
        if (!currentPassword) return 'Podaj aktualne hasło';
        if (newPassword.length < 6) return 'Nowe hasło musi mieć co najmniej 6 znaków';
        if (newPassword !== confirmPassword) return 'Hasła nie pasują do siebie';
        if (currentPassword === newPassword) return 'Nowe hasło musi być inne od obecnego';
        return null;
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
            <p className="text-[#5A6A7E] mb-6">Zmień swoje hasło dostępu do panelu administracyjnego</p>

            {success && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 text-green-700">
                    <Check size={20} />
                    <span>Hasło zostało zmienione pomyślnie</span>
                </div>
            )}

            {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-600">
                    <AlertCircle size={20} />
                    <span>{error}</span>
                </div>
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
                            minLength={6}
                            className="w-full px-4 py-3 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent transition-all"
                            placeholder="Min. 6 znaków"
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
        </div>
    );
}
