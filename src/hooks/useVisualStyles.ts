import { useMemo, useCallback } from 'react';
import { useVisualStylesStore } from '@/stores/visualStylesStore';
import type { HSLColor } from '@/types/theme';

/**
 * Hook for Typography Scale - Golden Ratio based sizing
 * Usage: const { getSize, sizes, styles } = useTypographyScale();
 */
export function useTypographyScale() {
  const { typography, calculateFontSize } = useVisualStylesStore();

  const sizes = useMemo(() => ({
    h1: calculateFontSize(3),
    h2: calculateFontSize(2),
    h3: calculateFontSize(1),
    body: calculateFontSize(0),
    small: calculateFontSize(-1),
    tiny: calculateFontSize(-2),
  }), [calculateFontSize]);

  const styles = useMemo(() => ({
    h1: {
      fontSize: `${sizes.h1}px`,
      fontFamily: typography.headingFont,
      letterSpacing: `${typography.kerningH1}em`,
      lineHeight: typography.lineHeight,
    },
    h2: {
      fontSize: `${sizes.h2}px`,
      fontFamily: typography.headingFont,
      letterSpacing: `${typography.kerningH2}em`,
      lineHeight: typography.lineHeight,
    },
    h3: {
      fontSize: `${sizes.h3}px`,
      fontFamily: typography.headingFont,
      letterSpacing: `${typography.kerningH3}em`,
      lineHeight: typography.lineHeight,
    },
    body: {
      fontSize: `${sizes.body}px`,
      fontFamily: typography.bodyFont,
      letterSpacing: `${typography.kerningBody}em`,
      lineHeight: typography.lineHeight,
    },
    small: {
      fontSize: `${sizes.small}px`,
      fontFamily: typography.bodyFont,
      lineHeight: typography.lineHeight,
    },
  }), [sizes, typography]);

  return { 
    getSize: calculateFontSize, 
    sizes, 
    styles,
    typography,
  };
}

/**
 * Hook for Luxury Photo Filter
 * Usage: const { filterStyle, filterCSS, enabled } = useLuxuryPhotoFilter();
 */
export function useLuxuryPhotoFilter() {
  const { photoFilter } = useVisualStylesStore();

  const filterStyle = useMemo(() => {
    if (!photoFilter.enabled) return {};
    return {
      filter: `brightness(${photoFilter.brightness}) saturate(${photoFilter.saturation}) sepia(${photoFilter.sepia}) contrast(${photoFilter.contrast})`,
    };
  }, [photoFilter]);

  const filterCSS = useMemo(() => {
    if (!photoFilter.enabled) return 'none';
    return `brightness(${photoFilter.brightness}) saturate(${photoFilter.saturation}) sepia(${photoFilter.sepia}) contrast(${photoFilter.contrast})`;
  }, [photoFilter]);

  return {
    enabled: photoFilter.enabled,
    filterStyle,
    filterCSS,
    config: photoFilter,
  };
}

/**
 * Hook for Scroll Reveal Animation Props (Framer Motion)
 * Usage: const animationProps = useScrollReveal();
 * Then: <motion.div {...animationProps}>
 */
export function useScrollReveal(customAnimation?: 'fade' | 'lift' | 'scale') {
  const { animation } = useVisualStylesStore();
  const { scrollReveal } = animation;

  const animationProps = useMemo(() => {
    if (!scrollReveal.enabled) {
      return {
        initial: undefined,
        whileInView: undefined,
        viewport: undefined,
        transition: undefined,
      };
    }

    const type = customAnimation || 'lift';

    switch (type) {
      case 'fade':
        return {
          initial: { opacity: 0 },
          whileInView: { opacity: 1 },
          viewport: { once: true, margin: '-50px' as const },
          transition: { duration: scrollReveal.duration },
        };
      case 'lift':
        return {
          initial: { opacity: 0, y: scrollReveal.yOffset },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-50px' as const },
          transition: {
            type: 'spring' as const,
            stiffness: scrollReveal.stiffness,
            damping: scrollReveal.damping,
          },
        };
      case 'scale':
        return {
          initial: { opacity: 0, scale: 0.95 },
          whileInView: { opacity: 1, scale: 1 },
          viewport: { once: true, margin: '-50px' as const },
          transition: { duration: scrollReveal.duration },
        };
      default:
        return {
          initial: undefined,
          whileInView: undefined,
          viewport: undefined,
          transition: undefined,
        };
    }
  }, [scrollReveal, customAnimation]);

  return {
    ...animationProps,
    enabled: scrollReveal.enabled,
  };
}

/**
 * Hook for Hover State Styles
 * Usage: const { defaultStyle, hoverStyle, transitionStyle } = useHoverState();
 */
export function useHoverState() {
  const { animation } = useVisualStylesStore();
  const { hoverStates } = animation;

  const hslToString = (color: HSLColor) => 
    `hsl(${color.h}, ${color.s}%, ${color.l}%)`;

  const hslToStringAlpha = (color: HSLColor, alpha: number) =>
    `hsla(${color.h}, ${color.s}%, ${color.l}%, ${alpha})`;

  const styles = useMemo(() => ({
    default: {
      background: hslToString(hoverStates.cardBgFrom),
    },
    hover: {
      background: hslToString(hoverStates.cardBgTo),
      boxShadow: `0 0 ${hoverStates.glowSpread}px ${hslToStringAlpha(hoverStates.glowColor, 0.4)}`,
    },
    transition: {
      transition: `all ${hoverStates.transitionDuration}s ease-out`,
    },
  }), [hoverStates]);

  return {
    ...styles,
    config: hoverStates,
  };
}

/**
 * Hook for Tone of Voice strings
 * Usage: const { t, tone } = useToneOfVoice();
 * Then: <h1>{t('welcome')}</h1>
 */
export function useToneOfVoiceStrings() {
  const { toneOfVoice, toneDictionary } = useVisualStylesStore();

  const t = useCallback((key: string): string => {
    return toneDictionary[toneOfVoice][key] || key;
  }, [toneOfVoice, toneDictionary]);

  return {
    t,
    tone: toneOfVoice,
    dictionary: toneDictionary[toneOfVoice],
  };
}

/**
 * Hook for Nesting Guard - Auto-adjust shadow/border for nested containers
 * Usage: const { applyGuard } = useNestingGuard();
 */
export function useNestingGuard() {
  const { nestingGuard, applyNestingGuard } = useVisualStylesStore();

  return {
    enabled: nestingGuard.enabled,
    applyGuard: applyNestingGuard,
    config: nestingGuard,
  };
}

/**
 * Hook for Custom CSS/Tailwind injection
 * Usage: const { customCSS, tailwindClasses, enabled } = useCustomStyles();
 */
export function useCustomStyles() {
  const { customStyles } = useVisualStylesStore();

  return {
    enabled: customStyles.enabled,
    customCSS: customStyles.customCSS,
    tailwindClasses: customStyles.tailwindClasses,
  };
}

/**
 * Combined hook for all Visual Styles
 */
export function useVisualStyles() {
  const store = useVisualStylesStore();
  const typography = useTypographyScale();
  const photoFilter = useLuxuryPhotoFilter();
  const scrollReveal = useScrollReveal();
  const hoverState = useHoverState();
  const toneOfVoice = useToneOfVoiceStrings();
  const nestingGuard = useNestingGuard();
  const customStyles = useCustomStyles();

  return {
    store,
    typography,
    photoFilter,
    scrollReveal,
    hoverState,
    toneOfVoice,
    nestingGuard,
    customStyles,
    exportManifest: store.exportManifest,
  };
}
