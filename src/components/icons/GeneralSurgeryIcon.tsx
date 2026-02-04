// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// General Surgery - Abstract medical cross with softened edges
export function GeneralSurgeryIcon({ isActive: _isActive = false, isHovered: _isHovered = false }) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Horizontal Bar */}
                <rect x="15" y="40" width="70" height="20" rx="10" fill={COLOR_MAIN} />

                {/* Vertical Bar */}
                <rect x="40" y="15" width="20" height="70" rx="10" fill={COLOR_MAIN} />

                {/* Center Circle Detail */}
                <circle cx="50" cy="50" r="5" fill="#fdfbfd" />

                {/* Soft Outline Ring */}
                <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="4"
                    opacity="0.3"
                />
            </svg>
        </div>
    );
}

export default GeneralSurgeryIcon;
