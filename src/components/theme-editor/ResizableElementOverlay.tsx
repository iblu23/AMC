import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ResizeHandle, HandlePosition } from './ResizeHandle';
import { ElementPosition } from '../../types/theme';

interface ResizableElementOverlayProps {
  elementId: string;
  position: ElementPosition;
  isSelected: boolean;
  onPositionChange: (position: ElementPosition) => void;
  onSelect: () => void;
  snapThreshold?: number;
  containerBounds?: DOMRect;
  onKeyboardActiveChange?: (active: boolean) => void;
}

interface DragState {
  isDragging: boolean;
  isResizing: boolean;
  resizeHandle?: HandlePosition;
  startX: number;
  startY: number;
  startPosition: ElementPosition;
  shiftKey: boolean;
}

const SNAP_THRESHOLD = 8;

export const ResizableElementOverlay: React.FC<ResizableElementOverlayProps> = ({
  elementId,
  position,
  isSelected,
  onPositionChange,
  onSelect,
  snapThreshold = SNAP_THRESHOLD,
  containerBounds,
  onKeyboardActiveChange,
}) => {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [snapLines, setSnapLines] = useState<{ x?: number; y?: number }>({});
  const [keyboardActive, setKeyboardActive] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Track Shift+Alt keyboard state
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.altKey) {
        setKeyboardActive(true);
        onKeyboardActiveChange?.(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey) {
        setKeyboardActive(false);
        onKeyboardActiveChange?.(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [onKeyboardActiveChange]);

  // Handle move (drag entire element) - only when Shift+Alt is pressed
  const handleMoveStart = useCallback((e: React.MouseEvent) => {
    if (position.locked) return;
    if (!keyboardActive) return; // Only allow drag when Shift+Alt is active
    e.stopPropagation();
    onSelect();
    
    setDragState({
      isDragging: true,
      isResizing: false,
      startX: e.clientX,
      startY: e.clientY,
      startPosition: { ...position },
      shiftKey: e.shiftKey,
    });
  }, [position, onSelect, keyboardActive]);

  // Handle resize from any of 8 handles
  const handleResizeStart = useCallback((e: React.MouseEvent, handle: HandlePosition) => {
    if (position.locked) return;
    e.stopPropagation();
    onSelect();

    setDragState({
      isDragging: false,
      isResizing: true,
      resizeHandle: handle,
      startX: e.clientX,
      startY: e.clientY,
      startPosition: { ...position },
      shiftKey: e.shiftKey,
    });
  }, [position, onSelect]);

  // Mouse move handler
  useEffect(() => {
    if (!dragState) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - dragState.startX;
      const deltaY = e.clientY - dragState.startY;
      const shiftKey = e.shiftKey;

      if (dragState.isDragging) {
        // Move mode
        let newX = dragState.startPosition.x + deltaX;
        let newY = dragState.startPosition.y + deltaY;

        // Apply snapping
        const snapped = applySnapping(newX, newY, position.width, position.height, snapThreshold);
        newX = snapped.x;
        newY = snapped.y;
        setSnapLines(snapped.snapLines);

        onPositionChange({
          ...position,
          x: newX,
          y: newY,
        });
      } else if (dragState.isResizing && dragState.resizeHandle) {
        // Resize mode
        const newPos = calculateResize(
          dragState.startPosition,
          deltaX,
          deltaY,
          dragState.resizeHandle,
          shiftKey
        );
        onPositionChange(newPos);
      }
    };

    const handleMouseUp = () => {
      setDragState(null);
      setSnapLines({});
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, position, onPositionChange, snapThreshold]);

  // Calculate new position/size based on resize handle
  const calculateResize = (
    start: ElementPosition,
    deltaX: number,
    deltaY: number,
    handle: HandlePosition,
    maintainAspect: boolean
  ): ElementPosition => {
    let { x, y, width, height } = start;
    const aspectRatio = start.width / start.height;

    switch (handle) {
      case 'top-left':
        x = start.x + deltaX;
        y = start.y + deltaY;
        width = start.width - deltaX;
        height = start.height - deltaY;
        if (maintainAspect) {
          const avgDelta = (Math.abs(deltaX) + Math.abs(deltaY)) / 2;
          const sign = deltaX < 0 || deltaY < 0 ? -1 : 1;
          width = start.width - sign * avgDelta;
          height = width / aspectRatio;
          x = start.x + start.width - width;
          y = start.y + start.height - height;
        }
        break;

      case 'top':
        y = start.y + deltaY;
        height = start.height - deltaY;
        if (maintainAspect) {
          width = height * aspectRatio;
          x = start.x + (start.width - width) / 2;
        }
        break;

      case 'top-right':
        y = start.y + deltaY;
        width = start.width + deltaX;
        height = start.height - deltaY;
        if (maintainAspect) {
          const avgDelta = (Math.abs(deltaX) + Math.abs(deltaY)) / 2;
          const sign = deltaX > 0 || deltaY < 0 ? 1 : -1;
          width = start.width + sign * avgDelta;
          height = width / aspectRatio;
          y = start.y + start.height - height;
        }
        break;

      case 'left':
        x = start.x + deltaX;
        width = start.width - deltaX;
        if (maintainAspect) {
          height = width / aspectRatio;
          y = start.y + (start.height - height) / 2;
        }
        break;

      case 'right':
        width = start.width + deltaX;
        if (maintainAspect) {
          height = width / aspectRatio;
          y = start.y + (start.height - height) / 2;
        }
        break;

      case 'bottom-left':
        x = start.x + deltaX;
        width = start.width - deltaX;
        height = start.height + deltaY;
        if (maintainAspect) {
          const avgDelta = (Math.abs(deltaX) + Math.abs(deltaY)) / 2;
          const sign = deltaX < 0 || deltaY > 0 ? 1 : -1;
          width = start.width + sign * avgDelta;
          height = width / aspectRatio;
          x = start.x + start.width - width;
        }
        break;

      case 'bottom':
        height = start.height + deltaY;
        if (maintainAspect) {
          width = height * aspectRatio;
          x = start.x + (start.width - width) / 2;
        }
        break;

      case 'bottom-right':
        width = start.width + deltaX;
        height = start.height + deltaY;
        if (maintainAspect) {
          const avgDelta = (Math.abs(deltaX) + Math.abs(deltaY)) / 2;
          const sign = deltaX > 0 || deltaY > 0 ? 1 : -1;
          width = start.width + sign * avgDelta;
          height = width / aspectRatio;
        }
        break;
    }

    // Enforce minimum size
    width = Math.max(100, width);
    height = Math.max(50, height);

    return { ...start, x, y, width, height };
  };

  // Apply snapping to grid and other elements
  const applySnapping = (
    x: number,
    y: number,
    width: number,
    height: number,
    threshold: number
  ): { x: number; y: number; snapLines: { x?: number; y?: number } } => {
    const snapLines: { x?: number; y?: number } = {};
    let snappedX = x;
    let snappedY = y;

    // Snap to container edges
    if (containerBounds) {
      if (Math.abs(x) < threshold) {
        snappedX = 0;
        snapLines.x = 0;
      }
      if (Math.abs(y) < threshold) {
        snappedY = 0;
        snapLines.y = 0;
      }
      if (Math.abs(x + width - containerBounds.width) < threshold) {
        snappedX = containerBounds.width - width;
        snapLines.x = containerBounds.width;
      }
      if (Math.abs(y + height - containerBounds.height) < threshold) {
        snappedY = containerBounds.height - height;
        snapLines.y = containerBounds.height;
      }
    }

    // Snap to center
    if (containerBounds) {
      const centerX = containerBounds.width / 2;
      const centerY = containerBounds.height / 2;
      const elementCenterX = x + width / 2;
      const elementCenterY = y + height / 2;

      if (Math.abs(elementCenterX - centerX) < threshold) {
        snappedX = centerX - width / 2;
        snapLines.x = centerX;
      }
      if (Math.abs(elementCenterY - centerY) < threshold) {
        snappedY = centerY - height / 2;
        snapLines.y = centerY;
      }
    }

    return { x: snappedX, y: snappedY, snapLines };
  };

  const overlayStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${position.x}px`,
    top: `${position.y}px`,
    width: `${position.width}px`,
    height: `${position.height}px`,
    border: isSelected 
      ? keyboardActive 
        ? '2px solid #10b981' 
        : '2px solid #3b82f6'
      : '2px dashed rgba(59, 130, 246, 0.3)',
    borderRadius: '4px',
    pointerEvents: 'auto',
    cursor: position.locked ? 'not-allowed' : keyboardActive ? 'move' : 'pointer',
    backgroundColor: isSelected 
      ? keyboardActive 
        ? 'rgba(16, 185, 129, 0.08)' 
        : 'rgba(59, 130, 246, 0.05)' 
      : 'transparent',
    transition: dragState ? 'none' : 'border 0.2s ease, background-color 0.2s ease',
    zIndex: isSelected ? 100 : 50,
    boxShadow: keyboardActive && isSelected ? '0 0 0 3px rgba(16, 185, 129, 0.2)' : 'none',
  };

  return (
    <>
      <div
        ref={overlayRef}
        style={overlayStyle}
        onMouseDown={handleMoveStart}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        {isSelected && !position.locked && (
          <>
            <ResizeHandle position="top-left" onMouseDown={handleResizeStart} />
            <ResizeHandle position="top" onMouseDown={handleResizeStart} />
            <ResizeHandle position="top-right" onMouseDown={handleResizeStart} />
            <ResizeHandle position="left" onMouseDown={handleResizeStart} />
            <ResizeHandle position="right" onMouseDown={handleResizeStart} />
            <ResizeHandle position="bottom-left" onMouseDown={handleResizeStart} />
            <ResizeHandle position="bottom" onMouseDown={handleResizeStart} />
            <ResizeHandle position="bottom-right" onMouseDown={handleResizeStart} />
          </>
        )}

        {isSelected && (
          <div
            style={{
              position: 'absolute',
              top: '-24px',
              left: '0',
              backgroundColor: '#3b82f6',
              color: 'white',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {elementId} • {Math.round(position.width)}×{Math.round(position.height)}
          </div>
        )}
      </div>

      {/* Snap guide lines */}
      {snapLines.x !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: `${snapLines.x}px`,
            top: 0,
            width: '1px',
            height: '100%',
            backgroundColor: '#ef4444',
            pointerEvents: 'none',
            zIndex: 200,
          }}
        />
      )}
      {snapLines.y !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: `${snapLines.y}px`,
            width: '100%',
            height: '1px',
            backgroundColor: '#ef4444',
            pointerEvents: 'none',
            zIndex: 200,
          }}
        />
      )}
    </>
  );
};
