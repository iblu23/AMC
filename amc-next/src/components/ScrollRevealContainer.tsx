'use client';

import { forwardRef, ReactNode } from 'react';
import { motion, type Variants } from 'framer-motion';
import { useScrollReveal } from '@/hooks/useVisualStyles';

type AnimationType = 'fade' | 'lift' | 'scale';

interface ScrollRevealContainerProps {
  animation?: AnimationType;
  delay?: number;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * ScrollRevealContainer - Wrapper component with scroll-triggered animations
 * Uses the "expensive" motion profile from Visual Styles Engine
 * 
 * Usage:
 * <ScrollRevealContainer>
 *   <YourContent />
 * </ScrollRevealContainer>
 * 
 * <ScrollRevealContainer animation="lift" delay={0.2}>
 *   <Card />
 * </ScrollRevealContainer>
 */
const ScrollRevealContainer = forwardRef<HTMLDivElement, ScrollRevealContainerProps>(
  ({ animation = 'lift', delay = 0, disabled = false, className, children }, ref) => {
    const scrollRevealProps = useScrollReveal(animation);

    // If disabled or scroll reveal is not enabled, render without animation
    if (disabled || !scrollRevealProps.enabled) {
      return (
        <div ref={ref} className={className}>
          {children}
        </div>
      );
    }

    return (
      <motion.div
        ref={ref}
        className={className}
        initial={scrollRevealProps.initial}
        whileInView={scrollRevealProps.whileInView}
        viewport={scrollRevealProps.viewport}
        transition={{ ...scrollRevealProps.transition, delay }}
      >
        {children}
      </motion.div>
    );
  }
);

ScrollRevealContainer.displayName = 'ScrollRevealContainer';

export default ScrollRevealContainer;

/**
 * Stagger container for animating multiple children with delay
 */
export function StaggerContainer({ 
  children, 
  staggerDelay = 0.1,
  animation = 'lift',
  className,
}: {
  children: ReactNode;
  staggerDelay?: number;
  animation?: AnimationType;
  className?: string;
}) {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay,
      },
    },
  };

  const getItemVariants = (): Variants => {
    if (animation === 'lift') {
      return {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 100, damping: 15 } },
      };
    }
    if (animation === 'scale') {
      return {
        hidden: { opacity: 0, scale: 0.95 },
        visible: { opacity: 1, scale: 1 },
      };
    }
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1 },
    };
  };

  const itemVariants = getItemVariants();

  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-50px' }}
    >
      {Array.isArray(children) 
        ? children.map((child, index) => (
            <motion.div key={index} variants={itemVariants}>
              {child}
            </motion.div>
          ))
        : <motion.div variants={itemVariants}>{children}</motion.div>
      }
    </motion.div>
  );
}
