import { useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { Wand2, Loader2, X, Sparkles } from 'lucide-react';

interface AIFormFillButtonProps {
    formType: 'staff' | 'procedure' | 'news' | 'service' | 'patient_content' | 'price_management';
    onFill: (data: Record<string, string | number>) => void;
    onFillMultilingual?: (data: Record<string, Record<string, string | number>>) => void;
    disabled?: boolean;
    autoFillText?: string;
}

export default function AIFormFillButton({
    formType,
    onFill,
    onFillMultilingual,
    disabled = false,
    autoFillText,
}: AIFormFillButtonProps) {
    const [showModal, setShowModal] = useState(false);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [mode, setMode] = useState<'single' | 'multilingual'>('single');
    const [priceSectionHints, setPriceSectionHints] = useState('');
    const [priceGenerateDetailedSections, setPriceGenerateDetailedSections] = useState(true);
    const isProcedureForm = formType === 'procedure';
    const isPriceManagementForm = formType === 'price_management';
    const isAutoFillMode = typeof autoFillText === 'string';

    const buildAIPayload = (rawPayload: string): string => {
        if (!isPriceManagementForm) {
            return rawPayload;
        }

        const sectionHints = priceSectionHints.trim() || 'auto';
        const detailedSectionsFlag = priceGenerateDetailedSections ? 'yes' : 'no';

        return `${rawPayload.trim()}\n\n[PRICE_MANAGEMENT_AI_SETTINGS]\nGENERATE_DETAILED_SECTIONS: ${detailedSectionsFlag}\nSECTION_HINTS: ${sectionHints}\nRETURN_FIELD: section_blueprint_json as valid JSON array string\nRETURN_FIELD: subcategory_candidates as comma-separated list`;
    };

    const handleFill = async (sourceText?: string) => {
        const payload = sourceText ?? text;
        const aiPayload = buildAIPayload(payload);
        if (!aiPayload.trim()) return;

        setLoading(true);
        setError(null);

        try {
            if (mode === 'multilingual' && onFillMultilingual) {
                const response = await adminApi.fillFormMultilingual(formType, aiPayload.trim());
                if (response.data) {
                    onFillMultilingual(response.data);
                    setShowModal(false);
                    setText('');
                    setPriceSectionHints('');
                    setPriceGenerateDetailedSections(true);
                }
            } else {
                const response = await adminApi.fillFormWithAI(formType, aiPayload.trim());
                if (response.data) {
                    onFill(response.data);
                    setShowModal(false);
                    setText('');
                    setPriceSectionHints('');
                    setPriceGenerateDetailedSections(true);
                }
            }
        } catch (err) {
            const raw = err instanceof Error ? err.message : '';
            const isRateLimit = raw.includes('429');
            const message = isRateLimit
                ? 'Zbyt wiele żądań do AI. Spróbuj ponownie za minutę.'
                : raw || 'Nie udało się wypełnić formularza';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const placeholders: Record<string, string> = {
        staff: 'Wklej bio lekarza, np.:\n\ndr n. med. Artur Śliwiński — specjalista chirurgii plastycznej, rekonstrukcyjnej i estetycznej. Absolwent Pomorskiego Uniwersytetu Medycznego w Szczecinie. Ponad 15 lat doświadczenia w chirurgii plastycznej. Specjalizuje się w zabiegach odmładzających twarzy, plastyce powiek, rhinoplastyce oraz augmentacji piersi.',
        procedure:
            'Opisz zabieg, np.:\n\nPlastyka powiek (Blepharoplastyka) — zabieg chirurgiczny korygujący opadające powieki górne i/lub dolne. Czas trwania ok. 90 minut. Wymaga konsultacji wstępnej i badań krwi. Cena do ustalenia indywidualnie. Kategoria: Chirurgia Plastyczna, podkategoria: Twarz.',
        news: 'Wklej treść artykułu lub opisz temat:\n\nArt Medical Center wprowadza innowacyjną technikę Deep Plane Face Lift, która zapewnia naturalnie wyglądające rezultaty odmłodzenia twarzy z krótszym czasem rekonwalescencji.',
        service:
            'Opisz usługę, np.:\n\nKonsultacja chirurgiczna — indywidualna konsultacja z chirurgiem plastycznym. Czas trwania 30 minut. Cena do ustalenia indywidualnie. Kategoria: Konsultacje.',
        price_management:
            'Opisz pozycję cennika, np.:\n\nPlastyka powiek górnych premium. Kategoria: Chirurgia Plastyczna, podkategoria: Twarz. Czas trwania 90 minut. Cena bazowa 12000 PLN. Cena wyświetlana: od 12 000 zł. Dodaj sekcje szczegółowe: Znieczulenie, Pobyt, Opcje dodatkowe.',
        patient_content:
            'Opisz treść dla pacjenta, np.:\n\nPrzygotowanie do zabiegu rinoplastyki — pacjent powinien odstawić leki przeciwkrzepliwe 7 dni przed zabiegiem, wykonać badania krwi, przyjść na czczo w dniu zabiegu. Kategoria: przygotowanie do wizyty.',
    };

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    if (isAutoFillMode) {
                        void handleFill(autoFillText);
                        return;
                    }
                    setShowModal(true);
                }}
                disabled={disabled || (isAutoFillMode && loading)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50"
            >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {loading && isAutoFillMode ? 'Uzupełniam...' : 'Wypełnij z AI'}
            </button>

            {!isAutoFillMode && showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden">
                        <div className="p-5 border-b flex justify-between items-center bg-[#F7F9FB]">
                            <div className="flex items-center gap-2">
                                <Wand2 size={20} className="text-[#1D5394]" />
                                <div>
                                    <h3 className="text-lg font-bold text-[#1A2332]">
                                        Wypełnij formularz z AI
                                    </h3>
                                    <p className="text-xs text-[#5A6A7E]">
                                        {isProcedureForm
                                            ? 'Podaj nazwę zabiegu, a AI wygeneruje komplet treści medycznych.'
                                            : isPriceManagementForm
                                              ? 'Hugging Face AI zaproponuje pola cennika: nazwa, kategoria, opis, czas oraz ceny.'
                                              : 'Hugging Face AI wyodrębni dane z tekstu i wypełni formularz.'}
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

                        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
                            {/* Mode selector */}
                            {onFillMultilingual && (
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMode('single')}
                                        className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                                            mode === 'single'
                                                ? 'bg-[#EAF1FB] border-[#DDE2E8] text-[#1D5394]'
                                                : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                                        }`}
                                    >
                                        🇵🇱 Tylko polski
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode('multilingual')}
                                        className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                                            mode === 'multilingual'
                                                ? 'bg-[#EAF1FB] border-[#DDE2E8] text-[#1D5394]'
                                                : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                                        }`}
                                    >
                                        🇵🇱🇬🇧🇩🇪 PL + EN + DE
                                    </button>
                                </div>
                            )}

                            {isProcedureForm ? (
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-[#1A2332]">
                                        Nazwa zabiegu
                                    </label>
                                    <input
                                        type="text"
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        placeholder="np. Plastyka powiek górnych"
                                        className="w-full px-4 py-3 text-sm border border-[#DDE2E8] rounded-xl focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        autoFocus
                                    />
                                    <p className="text-xs text-[#5A6A7E]">
                                        AI wygeneruje: Opis, Wymagania przygotowawcze, Przygotowania
                                        do zabiegu, Przeciwwskazania i Zdarzenia niepożądane.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <textarea
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        placeholder={
                                            placeholders[formType] || 'Wklej tekst do analizy...'
                                        }
                                        rows={16}
                                        className="w-full px-4 py-3 text-sm border border-[#DDE2E8] rounded-xl focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                        autoFocus
                                    />

                                    {isPriceManagementForm && (
                                        <>
                                            <label className="inline-flex items-center gap-2 rounded-lg bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E]">
                                                <input
                                                    type="checkbox"
                                                    checked={priceGenerateDetailedSections}
                                                    onChange={(e) =>
                                                        setPriceGenerateDetailedSections(
                                                            e.target.checked
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded text-[#1D5394]"
                                                />
                                                Generuj pełne sekcje szczegółowe cennika
                                            </label>

                                            <div>
                                                <label className="block text-sm font-medium text-[#1A2332] mb-1">
                                                    Wskazówki sekcji/subkategorii (opcjonalnie)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={priceSectionHints}
                                                    onChange={(e) =>
                                                        setPriceSectionHints(e.target.value)
                                                    }
                                                    placeholder="np. Twarz, Znieczulenie, Pobyt, Procedury uzupełniające"
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-xl focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                                <p className="text-xs text-[#5A6A7E] mt-1">
                                                    AI uzupełni pola główne oraz wygeneruje sekcje i
                                                    pozycje w edytorze szczegółowym.
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {error && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-sm text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void handleFill();
                                    }}
                                    disabled={loading || !text.trim()}
                                    className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50"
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
                                          : isProcedureForm
                                            ? 'Generuj treść zabiegu'
                                            : isPriceManagementForm
                                              ? 'Generuj kompletny cennik'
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
