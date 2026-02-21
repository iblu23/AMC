'use client';

import { useState } from 'react';
import { adminApi } from '@/services/adminApi';
import { Wand2, Loader2, X, Sparkles } from 'lucide-react';

interface AIFormFillButtonProps {
    formType: 'staff' | 'procedure' | 'news' | 'service';
    onFill: (data: Record<string, string | number>) => void;
    onFillMultilingual?: (data: Record<string, Record<string, string | number>>) => void;
    disabled?: boolean;
}

export default function AIFormFillButton({
    formType,
    onFill,
    onFillMultilingual,
    disabled = false,
}: AIFormFillButtonProps) {
    const [showModal, setShowModal] = useState(false);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [mode, setMode] = useState<'single' | 'multilingual'>('single');

    const handleFill = async () => {
        if (!text.trim()) return;

        setLoading(true);
        setError(null);

        try {
            if (mode === 'multilingual' && onFillMultilingual) {
                const response = await adminApi.fillFormMultilingual(formType, text.trim());
                if (response.data) {
                    onFillMultilingual(response.data);
                    setShowModal(false);
                    setText('');
                }
            } else {
                const response = await adminApi.fillFormWithAI(formType, text.trim());
                if (response.data) {
                    onFill(response.data);
                    setShowModal(false);
                    setText('');
                }
            }
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'Nie udało się wypełnić formularza';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const placeholders: Record<string, string> = {
        staff: 'Wklej bio lekarza, np.:\n\ndr n. med. Artur Śliwiński — specjalista chirurgii plastycznej, rekonstrukcyjnej i estetycznej. Absolwent Pomorskiego Uniwersytetu Medycznego w Szczecinie. Ponad 15 lat doświadczenia w chirurgii plastycznej. Specjalizuje się w zabiegach odmładzających twarzy, plastyce powiek, rhinoplastyce oraz augmentacji piersi.',
        procedure:
            'Opisz zabieg, np.:\n\nPlastyka powiek (Blepharoplastyka) — zabieg chirurgiczny korygujący opadające powieki górne i/lub dolne. Czas trwania ok. 90 minut. Wymaga konsultacji wstępnej i badań krwi. Cena od 5000 zł. Kategoria: Chirurgia Plastyczna, podkategoria: Twarz.',
        news: 'Wklej treść artykułu lub opisz temat:\n\nArt Medical Center wprowadza innowacyjną technikę Deep Plane Face Lift, która zapewnia naturalnie wyglądające rezultaty odmłodzenia twarzy z krótszym czasem rekonwalescencji.',
        service:
            'Opisz usługę, np.:\n\nKonsultacja chirurgiczna — indywidualna konsultacja z chirurgiem plastycznym. Czas trwania 30 minut. Cena 300 zł. Kategoria: Konsultacje.',
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setShowModal(true)}
                disabled={disabled}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg hover:from-violet-600 hover:to-purple-700 transition-all disabled:opacity-50 shadow-sm"
            >
                <Sparkles size={14} />
                Wypełnij z AI
            </button>

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
                        <div className="p-5 border-b flex justify-between items-center bg-gradient-to-r from-violet-50 to-purple-50">
                            <div className="flex items-center gap-2">
                                <Wand2 size={20} className="text-purple-600" />
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">
                                        Wypełnij formularz z AI
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        Gemini wyodrębni dane z tekstu i wypełni formularz
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                className="p-2 hover:bg-white/80 rounded-lg transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            {/* Mode selector */}
                            {onFillMultilingual && (
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMode('single')}
                                        className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                                            mode === 'single'
                                                ? 'bg-purple-100 border-purple-300 text-purple-700'
                                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        🇵🇱 Tylko polski
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode('multilingual')}
                                        className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                                            mode === 'multilingual'
                                                ? 'bg-purple-100 border-purple-300 text-purple-700'
                                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        🇵🇱🇬🇧🇩🇪 PL + EN + DE
                                    </button>
                                </div>
                            )}

                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder={placeholders[formType] || 'Wklej tekst do analizy...'}
                                rows={10}
                                className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                                autoFocus
                            />

                            {error && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFill}
                                    disabled={loading || !text.trim()}
                                    className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg hover:from-violet-600 hover:to-purple-700 transition-all disabled:opacity-50 shadow-sm"
                                >
                                    {loading ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Wand2 size={16} />
                                    )}
                                    {loading
                                        ? 'Analizuję...'
                                        : mode === 'multilingual'
                                          ? 'Wypełnij w 3 językach'
                                          : 'Wypełnij formularz'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
