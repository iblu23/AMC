// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Plastic Surgery - Abstract symmetrical contour lines suggesting refinement
export function PlasticSurgeryIcon({ isActive: _isActive = false, isHovered: _isHovered = false }) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Abstract Face Contour - Left */}
                <path
                    d="M50 15 C30 15, 15 35, 15 55 C15 80, 40 90, 50 90"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />

                {/* Abstract Face Contour - Right (Mirrored) */}
                <path
                    d="M50 15 C70 15, 85 35, 85 55 C85 80, 60 90, 50 90"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                />

                {/* Central Refinement Line */}
                <path
                    d="M50 25 L50 80"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.5"
                />

                {/* Symmetrical Curve Details */}
                <path
                    d="M30 60 Q 40 65, 50 65 Q 60 65, 70 60"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.7"
                />

                <circle cx="50" cy="15" r="4" fill={COLOR_MAIN} />
            </svg>
        </div>
    );
}

export default PlasticSurgeryIcon;
