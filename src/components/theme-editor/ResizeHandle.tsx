import React from 'react';

export type HandlePosition = 
  | 'top-left' | 'top' | 'top-right'
  | 'left' | 'right'
  | 'bottom-left' | 'bottom' | 'bottom-right';

interface ResizeHandleProps {
  position: HandlePosition;
  onMouseDown: (e: React.MouseEvent, position: HandlePosition) => void;
}

const HANDLE_SIZE = 10;
const HANDLE_OFFSET = -5;

const getHandleStyle = (position: HandlePosition): React.CSSProperties => {
  const base: React.CSSProperties = {
    position: 'absolute',
    backgroundColor: '#3b82f6',
    border: '2px solid white',
    borderRadius: '50%',
    width: `${HANDLE_SIZE}px`,
    height: `${HANDLE_SIZE}px`,
    cursor: getCursor(position),
    zIndex: 10,
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    transition: 'transform 0.1s ease',
  };

  switch (position) {
    case 'top-left':
      return { ...base, top: HANDLE_OFFSET, left: HANDLE_OFFSET };
    case 'top':
      return { ...base, top: HANDLE_OFFSET, left: '50%', transform: 'translateX(-50%)' };
    case 'top-right':
      return { ...base, top: HANDLE_OFFSET, right: HANDLE_OFFSET };
    case 'left':
      return { ...base, top: '50%', left: HANDLE_OFFSET, transform: 'translateY(-50%)' };
    case 'right':
      return { ...base, top: '50%', right: HANDLE_OFFSET, transform: 'translateY(-50%)' };
    case 'bottom-left':
      return { ...base, bottom: HANDLE_OFFSET, left: HANDLE_OFFSET };
    case 'bottom':
      return { ...base, bottom: HANDLE_OFFSET, left: '50%', transform: 'translateX(-50%)' };
    case 'bottom-right':
      return { ...base, bottom: HANDLE_OFFSET, right: HANDLE_OFFSET };
  }
};

const getCursor = (position: HandlePosition): string => {
  switch (position) {
    case 'top-left':
    case 'bottom-right':
      return 'nwse-resize';
    case 'top-right':
    case 'bottom-left':
      return 'nesw-resize';
    case 'top':
    case 'bottom':
      return 'ns-resize';
    case 'left':
    case 'right':
      return 'ew-resize';
  }
};

export const ResizeHandle: React.FC<ResizeHandleProps> = ({ position, onMouseDown }) => {
  return (
    <div
      style={getHandleStyle(position)}
      onMouseDown={(e) => {
        e.stopPropagation();
        onMouseDown(e, position);
      }}
      onMouseEnter={(e) => {
        (e.target as HTMLElement).style.transform = 
          position === 'top' || position === 'bottom' 
            ? 'translateX(-50%) scale(1.3)' 
            : position === 'left' || position === 'right'
            ? 'translateY(-50%) scale(1.3)'
            : 'scale(1.3)';
      }}
      onMouseLeave={(e) => {
        (e.target as HTMLElement).style.transform = 
          position === 'top' || position === 'bottom' 
            ? 'translateX(-50%)' 
            : position === 'left' || position === 'right'
            ? 'translateY(-50%)'
            : '';
      }}
    />
  );
};
