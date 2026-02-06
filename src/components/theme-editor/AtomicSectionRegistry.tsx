import { motion } from 'framer-motion';
import { useVisualStylesStore, type LayoutSection } from '@/stores/visualStylesStore';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import { deriveSpacingScale } from '@/utils/designTokenSync';
import { Calendar, Users, Sparkles, Heart, MessageCircle, Image, Mail } from 'lucide-react';

interface SectionProps {
  section: LayoutSection;
  isNested?: boolean;
}

const PADDING_MAP = {
  compact: 'py-8',
  normal: 'py-16',
  spacious: 'py-24',
};

const MAX_WIDTH_MAP = {
  narrow: 'max-w-3xl',
  medium: 'max-w-5xl',
  wide: 'max-w-7xl',
  full: 'max-w-full',
};

// Animation variants based on section settings
function getAnimationProps(section: LayoutSection, scrollReveal: { enabled: boolean; yOffset: number; stiffness: number; damping: number }) {
  if (!scrollReveal.enabled || section.settings.animation === 'none') {
    return {};
  }

  const variants = {
    fade: {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport: { once: true, margin: '-50px' },
      transition: { duration: 0.6 },
    },
    lift: {
      initial: { opacity: 0, y: scrollReveal.yOffset },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once: true, margin: '-50px' },
      transition: { type: 'spring', stiffness: scrollReveal.stiffness, damping: scrollReveal.damping },
    },
    scale: {
      initial: { opacity: 0, scale: 0.95 },
      whileInView: { opacity: 1, scale: 1 },
      viewport: { once: true, margin: '-50px' },
      transition: { duration: 0.5 },
    },
  };

  return variants[section.settings.animation as keyof typeof variants] || {};
}

// Medical Hero Section
function MedicalHeroSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`relative ${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
      style={{
        boxShadow: section.settings.glow
          ? `0 0 ${section.settings.glowIntensity * 60}px hsla(${theme.colors.primary.h}, ${theme.colors.primary.s}%, ${theme.colors.primary.l}%, ${section.settings.glowIntensity * 0.3})`
          : undefined,
      }}
    >
      <div className="text-center">
        <Sparkles className="w-12 h-12 mx-auto mb-4 text-purple-400/60" />
        <h1 
          className="text-3xl font-bold mb-4"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Medical Hero Section
        </h1>
        <p 
          className="text-lg opacity-80"
          style={{ color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)` }}
        >
          Luxury medical aesthetics experience
        </p>
      </div>
    </motion.section>
  );
}

// Doctor Carousel Section
function DoctorCarouselSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Users className="w-5 h-5 text-purple-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Our Medical Team
        </h2>
      </div>
      <div 
        className="grid grid-cols-3 gap-4"
        style={{ gap: section.settings.columnGap }}
      >
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-4 rounded-xl border transition-all"
            style={{
              background: `hsla(${theme.colors.card.h}, ${theme.colors.card.s}%, ${theme.colors.card.l}%, 0.8)`,
              borderColor: `hsla(${theme.colors.border.h}, ${theme.colors.border.s}%, ${theme.colors.border.l}%, 0.5)`,
            }}
          >
            <div className="w-full h-20 rounded-lg bg-gray-200/50 mb-3" />
            <p className="text-sm font-medium" style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}>
              Dr. Example {i}
            </p>
            <p className="text-xs opacity-60" style={{ color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)` }}>
              Specialist
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

// Booking Grid Section
function BookingGridSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Calendar className="w-5 h-5 text-emerald-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Book Appointment
        </h2>
      </div>
      <div 
        className="grid grid-cols-7 gap-2"
        style={{ gap: section.settings.columnGap / 2 }}
      >
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className="aspect-square rounded-lg border flex items-center justify-center text-xs transition-all hover:scale-105"
            style={{
              background: i % 3 === 0 
                ? `hsla(${theme.colors.primary.h}, ${theme.colors.primary.s}%, ${theme.colors.primary.l}%, 0.2)`
                : `hsla(${theme.colors.card.h}, ${theme.colors.card.s}%, ${theme.colors.card.l}%, 0.5)`,
              borderColor: `hsla(${theme.colors.border.h}, ${theme.colors.border.s}%, ${theme.colors.border.l}%, 0.3)`,
              color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)`,
            }}
          >
            {i + 1}
          </div>
        ))}
      </div>
    </motion.section>
  );
}

// Service Cards Section
function ServiceCardsSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation, applyNestingGuard } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  // Apply nesting guard if nested
  const baseBoxShadow = section.settings.glow
    ? `0 0 ${section.settings.glowIntensity * 40}px hsla(${animation.hoverStates.glowColor.h}, ${animation.hoverStates.glowColor.s}%, ${animation.hoverStates.glowColor.l}%, 0.3)`
    : 'none';
  const baseBorderOpacity = 0.3;

  const { boxShadow, borderOpacity } = applyNestingGuard(false, baseBoxShadow, baseBorderOpacity);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Heart className="w-5 h-5 text-rose-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Our Services
        </h2>
      </div>
      <div 
        className="grid grid-cols-2 gap-4"
        style={{ gap: section.settings.columnGap }}
      >
        {['Facial Rejuvenation', 'Body Contouring', 'Skin Treatments', 'Wellness'].map((service) => (
          <div
            key={service}
            className="p-5 rounded-xl border transition-all duration-300 hover:scale-[1.02] cursor-pointer"
            style={{
              background: `hsla(${animation.hoverStates.cardBgFrom.h}, ${animation.hoverStates.cardBgFrom.s}%, ${animation.hoverStates.cardBgFrom.l}%, 0.9)`,
              borderColor: `hsla(${theme.colors.border.h}, ${theme.colors.border.s}%, ${theme.colors.border.l}%, ${borderOpacity})`,
              boxShadow,
            }}
          >
            <Sparkles className="w-6 h-6 mb-2 text-purple-400" />
            <h3 
              className="font-medium mb-1"
              style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
            >
              {service}
            </h3>
            <p 
              className="text-xs opacity-70"
              style={{ color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)` }}
            >
              Premium treatment options
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

// Testimonial Slider Section
function TestimonialSliderSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <MessageCircle className="w-5 h-5 text-blue-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Testimonials
        </h2>
      </div>
      <div 
        className="p-6 rounded-xl border text-center"
        style={{
          background: `hsla(${theme.colors.card.h}, ${theme.colors.card.s}%, ${theme.colors.card.l}%, 0.6)`,
          borderColor: `hsla(${theme.colors.border.h}, ${theme.colors.border.s}%, ${theme.colors.border.l}%, 0.4)`,
        }}
      >
        <p 
          className="text-lg italic mb-4"
          style={{ color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)` }}
        >
          "An exceptional experience from start to finish."
        </p>
        <p className="text-sm font-medium" style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}>
          — Happy Client
        </p>
      </div>
    </motion.section>
  );
}

// Procedure Showcase Section
function ProcedureShowcaseSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-amber-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Featured Procedures
        </h2>
      </div>
      <div className="grid grid-cols-3 gap-4" style={{ gap: section.settings.columnGap }}>
        {['Botox', 'Fillers', 'Laser'].map((proc) => (
          <div key={proc} className="text-center">
            <div 
              className="aspect-video rounded-xl mb-2"
              style={{ background: `hsla(${theme.colors.muted.h}, ${theme.colors.muted.s}%, ${theme.colors.muted.l}%, 0.5)` }}
            />
            <p className="text-sm font-medium" style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}>
              {proc}
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

// Contact Form Section
function ContactFormSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Mail className="w-5 h-5 text-indigo-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Contact Us
        </h2>
      </div>
      <div 
        className="p-6 rounded-xl border"
        style={{
          background: `hsla(${theme.colors.card.h}, ${theme.colors.card.s}%, ${theme.colors.card.l}%, 0.7)`,
          borderColor: `hsla(${theme.colors.border.h}, ${theme.colors.border.s}%, ${theme.colors.border.l}%, 0.4)`,
        }}
      >
        <div className="space-y-3">
          <div className="h-10 rounded-lg" style={{ background: `hsla(${theme.colors.muted.h}, ${theme.colors.muted.s}%, ${theme.colors.muted.l}%, 0.5)` }} />
          <div className="h-10 rounded-lg" style={{ background: `hsla(${theme.colors.muted.h}, ${theme.colors.muted.s}%, ${theme.colors.muted.l}%, 0.5)` }} />
          <div className="h-20 rounded-lg" style={{ background: `hsla(${theme.colors.muted.h}, ${theme.colors.muted.s}%, ${theme.colors.muted.l}%, 0.5)` }} />
          <button 
            className="w-full py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: `hsl(${theme.colors.primary.h}, ${theme.colors.primary.s}%, ${theme.colors.primary.l}%)` }}
          >
            Send Message
          </button>
        </div>
      </div>
    </motion.section>
  );
}

// Gallery Mosaic Section
function GalleryMosaicSection({ section }: SectionProps) {
  const { theme } = useThemeConfig();
  const { animation } = useVisualStylesStore();
  const animProps = getAnimationProps(section, animation.scrollReveal);

  return (
    <motion.section
      {...animProps}
      className={`${PADDING_MAP[section.settings.padding]} ${MAX_WIDTH_MAP[section.settings.maxWidth]} mx-auto px-6`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Image className="w-5 h-5 text-teal-400" />
        <h2 
          className="text-xl font-semibold"
          style={{ color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)` }}
        >
          Gallery
        </h2>
      </div>
      <div 
        className="grid grid-cols-4 gap-2"
        style={{ gap: section.settings.columnGap / 2 }}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={`rounded-lg ${i === 0 || i === 5 ? 'col-span-2 row-span-2 aspect-square' : 'aspect-square'}`}
            style={{ background: `hsla(${theme.colors.muted.h}, ${theme.colors.muted.s}%, ${theme.colors.muted.l}%, ${0.3 + (i % 3) * 0.15})` }}
          />
        ))}
      </div>
    </motion.section>
  );
}

// Section Renderer
export function AtomicSection({ section, isNested }: SectionProps) {
  if (!section.enabled) return null;

  const components: Record<string, React.FC<SectionProps>> = {
    MedicalHero: MedicalHeroSection,
    DoctorCarousel: DoctorCarouselSection,
    BookingGrid: BookingGridSection,
    ServiceCards: ServiceCardsSection,
    TestimonialSlider: TestimonialSliderSection,
    ProcedureShowcase: ProcedureShowcaseSection,
    ContactForm: ContactFormSection,
    GalleryMosaic: GalleryMosaicSection,
  };

  const Component = components[section.type];
  if (!Component) return null;

  return <Component section={section} isNested={isNested} />;
}

// Full Layout Preview
export default function AtomicSectionRegistry() {
  const { sections, sectionPadding, showGrid } = useVisualStylesStore();
  const { theme } = useThemeConfig();
  const { spacingTokens } = useThemeEditorStore();

  // Derive context-aware spacing from the unified token system
  const derivedSpacing = deriveSpacingScale(spacingTokens.basePadding);
  // Use the derived normal padding if the store's basePadding differs from default,
  // otherwise fall back to the visual styles store's sectionPadding
  const effectivePadding = spacingTokens.basePadding !== 16
    ? derivedSpacing.sectionPaddingNormal
    : sectionPadding;

  const sortedSections = [...sections].sort((a, b) => a.order - b.order);

  return (
    <div 
      className="min-h-full"
      style={{
        background: `hsl(${theme.colors.background.h}, ${theme.colors.background.s}%, ${theme.colors.background.l}%)`,
        paddingTop: effectivePadding / 2,
        paddingBottom: effectivePadding / 2,
      }}
    >
      {showGrid && (
        <div className="fixed inset-0 pointer-events-none z-50 opacity-10">
          <div className="h-full w-full" style={{ backgroundImage: 'linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
        </div>
      )}
      {sortedSections.map((section) => (
        <AtomicSection key={section.id} section={section} />
      ))}
    </div>
  );
}
