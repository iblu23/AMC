import React, { useState, useEffect } from 'react';
import { ResizableElementOverlay } from './ResizableElementOverlay';
import { GridOverlay } from './GridOverlay';
import { ElementPosition } from '../../types/theme';

interface ResizableElement {
  id: string;
  selector: string;
  position: ElementPosition;
  onPositionChange: (position: ElementPosition) => void;
}

interface IframeResizeOverlayProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  elements: ResizableElement[];
  selectedElementId?: string;
  onSelectElement: (id: string) => void;
  enabled: boolean;
  gridVisible?: boolean;
  onKeyboardActiveChange?: (active: boolean) => void;
}

export const IframeResizeOverlay: React.FC<IframeResizeOverlayProps> = ({
  iframeRef,
  elements,
  selectedElementId,
  onSelectElement,
  enabled,
  gridVisible = false,
  onKeyboardActiveChange,
}) => {
  const [containerBounds, setContainerBounds] = useState<DOMRect | null>(null);

  // Debug logging
  useEffect(() => {
    if (enabled) {
      console.log('[IframeResizeOverlay] Active', {
        enabled,
        gridVisible,
        elementsCount: elements.length,
        hasIframe: !!iframeRef.current
      });
    }
  }, [enabled, gridVisible, elements.length, iframeRef]);

  // Update container bounds when iframe resizes
  useEffect(() => {
    if (!iframeRef.current) return;

    const updateBounds = () => {
      const rect = iframeRef.current?.getBoundingClientRect();
      if (rect) {
        setContainerBounds(rect);
      }
    };

    updateBounds();
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds); // Add scroll listener

    return () => {
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds);
    };
  }, [iframeRef]);

  if (!enabled || !containerBounds) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        left: containerBounds.left,
        top: containerBounds.top,
        width: containerBounds.width,
        height: containerBounds.height,
        pointerEvents: 'none',
        zIndex: 9999,
        overflow: 'hidden',
      }}
    >
      {/* Grid Overlay */}
      <GridOverlay
        visible={gridVisible}
        gridSize={50}
        containerBounds={containerBounds}
        color="#8b5cf6"
        opacity={0.2}
      />

      {/* Resizable Element Overlays */}
      {elements.map((element) => (
        <ResizableElementOverlay
          key={element.id}
          elementId={element.id}
          position={element.position}
          isSelected={selectedElementId === element.id}
          onPositionChange={element.onPositionChange}
          onSelect={() => onSelectElement(element.id)}
          containerBounds={containerBounds}
          onKeyboardActiveChange={onKeyboardActiveChange}
        />
      ))}

      {/* Instructions overlay */}
      {selectedElementId && (
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 500,
            pointerEvents: 'none',
            zIndex: 300,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <span>🖱️ Drag to move</span>
            <span>•</span>
            <span>↔️ Drag handles to resize</span>
            <span>•</span>
            <span>⇧ Hold Shift to constrain aspect ratio</span>
          </div>
        </div>
      )}
    </div>
  );
};
