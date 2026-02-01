// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Aesthetic Medicine - Abstract swirl suggesting beauty and harmony
export function AestheticMedicineIcon({
    isActive: _isActive = false,
    isHovered: _isHovered = false,
}) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Organic Petal/Drop Shape */}
                <path
                    d="M50 15 C70 15, 85 40, 50 85 C15 40, 30 15, 50 15 Z"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Inner Curve */}
                <path
                    d="M50 35 C65 35, 65 50, 50 70 C35 50, 35 35, 50 35 Z"
                    fill={COLOR_MAIN}
                    opacity="0.4"
                />

                {/* Satellite Dots */}
                <circle cx="25" cy="50" r="4" fill={COLOR_MAIN} opacity="0.8" />
                <circle cx="75" cy="50" r="4" fill={COLOR_MAIN} opacity="0.8" />
            </svg>
        </div>
    );
}

export default AestheticMedicineIcon;
