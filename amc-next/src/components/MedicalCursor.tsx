'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVisualStylesStore } from '@/stores/visualStylesStore';

export default function MedicalCursor() {
  const { animation } = useVisualStylesStore();
  const { medicalCursor } = animation;

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    setPosition({ x: e.clientX, y: e.clientY });
    setIsVisible(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsVisible(false);
  }, []);

  useEffect(() => {
    if (!medicalCursor.enabled) return;

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isInteractive = 
        target.tagName === 'BUTTON' ||
        target.tagName === 'A' ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        !!target.closest('button') ||
        !!target.closest('a') ||
        !!target.closest('[role="button"]') ||
        !!target.closest('[data-interactive]') ||
        target.classList.contains('cursor-pointer');
      
      setIsHovering(isInteractive);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [medicalCursor.enabled, handleMouseMove, handleMouseLeave]);

  if (!medicalCursor.enabled) return null;

  const { color, size, expandScale, blurOnHover } = medicalCursor;
  const currentSize = isHovering ? size * expandScale : size;
  const currentBlur = isHovering ? blurOnHover : 0;
  const currentOpacity = isHovering ? (color.a || 0.5) * 0.7 : (color.a || 0.5);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed pointer-events-none z-[9999] mix-blend-difference"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ 
            opacity: 1, 
            scale: 1,
            x: position.x - currentSize / 2,
            y: position.y - currentSize / 2,
          }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{
            x: { type: 'spring', stiffness: 500, damping: 28 },
            y: { type: 'spring', stiffness: 500, damping: 28 },
            scale: { type: 'spring', stiffness: 300, damping: 20 },
          }}
          style={{
            width: currentSize,
            height: currentSize,
          }}
        >
          <motion.div
            className="w-full h-full rounded-full border-2"
            animate={{
              scale: isHovering ? 1 : 1,
              filter: `blur(${currentBlur}px)`,
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            style={{
              borderColor: `hsla(${color.h}, ${color.s}%, ${color.l}%, ${currentOpacity})`,
              background: `hsla(${color.h}, ${color.s}%, ${color.l}%, ${currentOpacity * 0.2})`,
              boxShadow: isHovering 
                ? `0 0 20px hsla(${color.h}, ${color.s}%, ${color.l}%, ${currentOpacity * 0.5})`
                : 'none',
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Hook to get cursor styles for custom implementation
export function useMedicalCursorStyles() {
  const { animation } = useVisualStylesStore();
  const { medicalCursor } = animation;

  if (!medicalCursor.enabled) {
    return { enabled: false, styles: {} };
  }

  return {
    enabled: true,
    styles: {
      cursor: 'none',
    },
    cursorStyles: {
      default: {
        width: medicalCursor.size,
        height: medicalCursor.size,
        borderColor: `hsla(${medicalCursor.color.h}, ${medicalCursor.color.s}%, ${medicalCursor.color.l}%, ${medicalCursor.color.a || 0.5})`,
        background: `hsla(${medicalCursor.color.h}, ${medicalCursor.color.s}%, ${medicalCursor.color.l}%, 0.1)`,
      },
      hover: {
        width: medicalCursor.size * medicalCursor.expandScale,
        height: medicalCursor.size * medicalCursor.expandScale,
        filter: `blur(${medicalCursor.blurOnHover}px)`,
        borderColor: `hsla(${medicalCursor.color.h}, ${medicalCursor.color.s}%, ${medicalCursor.color.l}%, ${(medicalCursor.color.a || 0.5) * 0.7})`,
        background: `hsla(${medicalCursor.color.h}, ${medicalCursor.color.s}%, ${medicalCursor.color.l}%, 0.15)`,
      },
    },
  };
}
