// Global Style Constants
const COLOR_MAIN = '#5c4a6e';

// Orthopedics - Abstract bone/joint geometric form
export function OrthopedicsIcon({ isActive: _isActive = false, isHovered: _isHovered = false }) {
    return (
        <div className="w-full h-full bg-[#fdfbfd] rounded-xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Upper Bone Segment */}
                <rect x="38" y="15" width="24" height="30" rx="8" fill={COLOR_MAIN} />

                {/* Lower Bone Segment */}
                <rect x="38" y="55" width="24" height="30" rx="8" fill={COLOR_MAIN} />

                {/* Joint Circle */}
                <circle cx="50" cy="50" r="12" fill="#fdfbfd" stroke={COLOR_MAIN} strokeWidth="5" />

                {/* Connection Dots */}
                <circle cx="20" cy="50" r="4" fill={COLOR_MAIN} opacity="0.6" />
                <circle cx="80" cy="50" r="4" fill={COLOR_MAIN} opacity="0.6" />

                {/* Structure Lines */}
                <path
                    d="M25 50 L38 50 M62 50 L75 50"
                    fill="none"
                    stroke={COLOR_MAIN}
                    strokeWidth="3"
                    opacity="0.6"
                />
            </svg>
        </div>
    );
}

export default OrthopedicsIcon;
