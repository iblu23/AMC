// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Aesthetic Gynecology - Abstract feminine and medical harmony symbol
export function AestheticGynecologyIcon({
    isActive: _isActive = false,
    isHovered: _isHovered = false,
}) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Abstract Uterus/Feminine Shape */}
                <path
                    d="M25 40 Q25 20, 50 20 Q75 20, 75 40 Q75 60, 50 75 Q25 60, 25 40 Z"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Inner Circle/Life Symbol */}
                <circle cx="50" cy="45" r="10" fill={COLOR_MAIN} opacity="0.25" />

                {/* Lower Stem - Medical Symbol Anchor */}
                <path
                    d="M50 75 L50 90"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />
                <path
                    d="M35 85 L65 85"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}

export default AestheticGynecologyIcon;
