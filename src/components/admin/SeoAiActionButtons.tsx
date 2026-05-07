import { Sparkles } from 'lucide-react';

interface SeoAiActionButtonsProps {
    onInjectSchema: () => void;
    onInjectHreflang: () => void | Promise<void>;
    onFormatSchema: () => void;
    schemaReady?: boolean;
    hreflangReady?: boolean;
    schemaLabel?: string;
    schemaReadyLabel?: string;
    hreflangLabel?: string;
    hreflangReadyLabel?: string;
    formatLabel?: string;
    disableFormat?: boolean;
    className?: string;
}

/**
 * Shared action strip for SEO editors to keep schema/hreflang actions consistent.
 */
export default function SeoAiActionButtons({
    onInjectSchema,
    onInjectHreflang,
    onFormatSchema,
    schemaReady = false,
    hreflangReady = false,
    schemaLabel = 'Inject Schema.org JSON',
    schemaReadyLabel = 'Inject Schema.org JSON ✓',
    hreflangLabel = 'Prepare hreflang everywhere',
    hreflangReadyLabel = 'Hreflang ready everywhere ✓',
    formatLabel = 'Format JSON',
    disableFormat = false,
    className = '',
}: SeoAiActionButtonsProps) {
    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`.trim()}>
            <button
                type="button"
                onClick={onInjectSchema}
                className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
            >
                <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                {schemaReady ? schemaReadyLabel : schemaLabel}
            </button>

            <button
                type="button"
                onClick={() => void onInjectHreflang()}
                className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
            >
                <Sparkles className="w-3.5 h-3.5 text-[#CEA277]" />
                {hreflangReady ? hreflangReadyLabel : hreflangLabel}
            </button>

            <button
                type="button"
                onClick={onFormatSchema}
                disabled={disableFormat}
                className="px-3 py-1.5 rounded-full border border-[#DDE2E8] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F0F4F8] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {formatLabel}
            </button>
        </div>
    );
}
