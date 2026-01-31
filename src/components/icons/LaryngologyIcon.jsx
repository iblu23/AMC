// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Laryngology - Abstract throat and airway symbol
export function LaryngologyIcon({ isActive = false, isHovered = false }) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Vertical Airway Tube */}
                <path
                    d="M35 20 L35 75 Q35 90, 50 90 Q65 90, 65 75 L65 20"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Sound Wave Rings */}
                <path
                    d="M20 40 Q5 55, 20 70"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.7"
                />
                <path
                    d="M80 40 Q95 55, 80 70"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.7"
                />

                {/* Vocal Cord V-Shape */}
                <path
                    d="M40 40 L50 65 L60 40"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </div>
    );
}

export default LaryngologyIcon;
