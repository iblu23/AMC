import { logger } from '@/lib/client-logger';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { adminApi, type SectionBackground } from '../../services/adminApi';
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const PAGE_KEYS = [
    { key: 'contact', label: 'Kontakt', description: 'Tło sekcji intro na stronie kontaktowej' },
    { key: 'gallery', label: 'Galeria', description: 'Tło sekcji intro na stronie galerii' },
    { key: 'booking', label: 'Rezerwacja', description: 'Tło sekcji intro na stronie rezerwacji' },
    {
        key: 'consultation',
        label: 'Konsultacja',
        description: 'Tło sekcji intro na stronie konsultacji',
    },
    {
        key: 'for-patients',
        label: 'Dla Pacjentów',
        description: 'Tło sekcji intro na stronie dla pacjentów',
    },
    { key: 'news', label: 'Aktualności', description: 'Tło sekcji intro na stronie aktualności' },
    {
        key: 'our-center',
        label: 'Nasze Centrum',
        description: 'Tło sekcji intro na stronie naszego centrum',
    },
    {
        key: 'international-plastic-surgery-poland',
        label: 'International Plastic Surgery Poland',
        description: 'Tło sekcji galerii na stronie international-plastic-surgery-poland',
    },
    {
        key: 'plastic-surgery-germany-patients',
        label: 'Plastic Surgery Germany Patients',
        description: 'Tło sekcji galerii na stronie plastic-surgery-germany-patients',
    },
    {
        key: 'plastic-surgery-uk-patients',
        label: 'Plastic Surgery UK Patients',
        description: 'Tło sekcji galerii na stronie plastic-surgery-uk-patients',
    },
    {
        key: 'plastic-surgery-usa-patients',
        label: 'Plastic Surgery USA Patients',
        description: 'Tło sekcji galerii na stronie plastic-surgery-usa-patients',
    },
    { key: 'price-list', label: 'Cennik', description: 'Tło sekcji intro na stronie cennika' },
    { key: 'procedures', label: 'Zabiegi', description: 'Tło sekcji intro na stronie zabiegów' },
    { key: 'staff', label: 'Zespół', description: 'Tło sekcji intro na stronie zespołu' },
];

function getBackgroundUrl(url: string): string {
    return resolveMediaUrl(url);
}

interface BackgroundCardProps {
    pageKey: string;
    label: string;
    description: string;
    background: SectionBackground | null;
    onRefresh: () => void;
}

function BackgroundCard({
    pageKey,
    label,
    description,
    background,
    onRefresh,
}: BackgroundCardProps) {
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            await adminApi.uploadSectionBackground(pageKey, file);
            onRefresh();
        } catch (error) {
            logger.error('Upload failed:', { error: error });
            alert('Nie udało się przesłać zdjęcia');
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDelete = async () => {
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie tła?')) return;

        try {
            await adminApi.deleteSectionBackground(pageKey);
            onRefresh();
        } catch (error) {
            logger.error('Delete failed:', { error: error });
            alert('Nie udało się usunąć zdjęcia');
        }
    };

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] overflow-hidden">
            <div className="p-4 flex items-start gap-4">
                {/* Preview */}
                <div className="w-32 h-20 rounded-lg overflow-hidden bg-[#F0F4F8] border border-[#DDE2E8] flex-shrink-0">
                    {background ? (
                        <Image
                            src={getBackgroundUrl(background.url)}
                            alt={`Tło ${label}`}
                            className="w-full h-full object-cover"
                            width={128}
                            height={80}
                            unoptimized
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon size={24} className="text-[#8FA0B4]" />
                        </div>
                    )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-[#1A2332]">{label}</h4>
                    <p className="text-xs text-[#5A6A7E] mt-0.5">{description}</p>
                    {background && (
                        <p className="text-xs text-[#8FA0B4] mt-1 truncate">
                            {background.original_name} · {Math.round((background.size || 0) / 1024)}{' '}
                            KB
                        </p>
                    )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUpload}
                        className="hidden"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1D5394] text-white text-xs rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                    >
                        <Upload size={14} />
                        {uploading ? 'Przesyłanie...' : background ? 'Zmień' : 'Dodaj'}
                    </button>
                    {background && (
                        <button
                            onClick={handleDelete}
                            className="p-1.5 bg-red-500/90 text-white rounded-lg hover:bg-red-600 transition-colors"
                            title="Usuń tło"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function SectionBackgroundsManager() {
    const [backgrounds, setBackgrounds] = useState<SectionBackground[]>([]);
    const [loading, setLoading] = useState(true);

    const loadBackgrounds = async () => {
        try {
            setLoading(true);
            const response = await adminApi.getSectionBackgrounds();
            if (response.data) {
                setBackgrounds(response.data);
            }
        } catch (error) {
            logger.error('Failed to load section backgrounds:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBackgrounds();
    }, []);

    const getBackground = (pageKey: string): SectionBackground | null => {
        return backgrounds.find((b) => b.page_key === pageKey) || null;
    };

    if (loading) {
        return (
            <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-indigo-900 mb-1">
                    Zdjęcia Tła Sekcji Intro
                </h3>
                <p className="text-sm text-indigo-700">
                    Zarządzaj zdjęciami tła wyświetlanymi za nagłówkiem na każdej podstronie (oprócz
                    strony głównej)
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PAGE_KEYS.map(({ key, label, description }) => (
                    <BackgroundCard
                        key={key}
                        pageKey={key}
                        label={label}
                        description={description}
                        background={getBackground(key)}
                        onRefresh={loadBackgrounds}
                    />
                ))}
            </div>
        </div>
    );
}
