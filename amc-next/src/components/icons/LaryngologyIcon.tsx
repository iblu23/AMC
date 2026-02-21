// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Laryngology - Abstract throat/neck contours
export function LaryngologyIcon({ isActive: _isActive = false, isHovered: _isHovered = false }) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Neck/Throat Outline - Left */}
                <path
                    d="M30 20 Q 35 50, 30 90"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />

                {/* Neck/Throat Outline - Right */}
                <path
                    d="M70 20 Q 65 50, 70 90"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />

                {/* Vocal Cords / Larynx Representation (Central) */}
                <path
                    d="M40 40 Q 50 60, 60 40"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="5"
                    strokeLinecap="round"
                />
                <path
                    d="M40 60 Q 50 40, 60 60"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="5"
                    strokeLinecap="round"
                />

                {/* Trachea Rings */}
                <path
                    d="M42 75 Q 50 80, 58 75"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.6"
                />
                <circle cx="50" cy="25" r="4" fill={COLOR_MAIN} opacity="0.8" />
            </svg>
        </div>
    );
}

export default LaryngologyIcon;
