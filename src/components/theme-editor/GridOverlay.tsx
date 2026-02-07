import React from 'react';

interface GridOverlayProps {
  visible: boolean;
  gridSize?: number;
  containerBounds?: DOMRect;
  color?: string;
  opacity?: number;
}

export const GridOverlay: React.FC<GridOverlayProps> = ({
  visible,
  gridSize = 50,
  containerBounds,
  color = '#3b82f6',
  opacity = 0.15,
}) => {
  if (!visible || !containerBounds) return null;

  const { width, height } = containerBounds;

  return (
    <svg
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <defs>
        <pattern
          id="grid-pattern"
          width={gridSize}
          height={gridSize}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
            fill="none"
            stroke={color}
            strokeWidth="1"
            opacity={opacity}
          />
        </pattern>
        <pattern
          id="grid-pattern-major"
          width={gridSize * 5}
          height={gridSize * 5}
          patternUnits="userSpaceOnUse"
        >
          <rect
            width={gridSize * 5}
            height={gridSize * 5}
            fill="url(#grid-pattern)"
          />
          <path
            d={`M ${gridSize * 5} 0 L 0 0 0 ${gridSize * 5}`}
            fill="none"
            stroke={color}
            strokeWidth="2"
            opacity={opacity * 2}
          />
        </pattern>
      </defs>
      
      {/* Grid pattern */}
      <rect width="100%" height="100%" fill="url(#grid-pattern-major)" />
      
      {/* Center crosshair */}
      <line
        x1={width / 2}
        y1="0"
        x2={width / 2}
        y2={height}
        stroke="#ef4444"
        strokeWidth="1"
        strokeDasharray="5,5"
        opacity={opacity * 3}
      />
      <line
        x1="0"
        y1={height / 2}
        x2={width}
        y2={height / 2}
        stroke="#ef4444"
        strokeWidth="1"
        strokeDasharray="5,5"
        opacity={opacity * 3}
      />
      
      {/* Corner markers */}
      <circle cx="0" cy="0" r="4" fill={color} opacity={opacity * 4} />
      <circle cx={width} cy="0" r="4" fill={color} opacity={opacity * 4} />
      <circle cx="0" cy={height} r="4" fill={color} opacity={opacity * 4} />
      <circle cx={width} cy={height} r="4" fill={color} opacity={opacity * 4} />
      
      {/* Grid size indicator */}
      <text
        x="10"
        y="20"
        fill={color}
        fontSize="11"
        fontWeight="600"
        opacity={opacity * 4}
      >
        Grid: {gridSize}px
      </text>
    </svg>
  );
};
