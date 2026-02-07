import { useState, useMemo, useRef, useEffect } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import type { ThemeConfig } from '@/types/theme';
import type { PreviewState, FocusTarget } from './types';
import { VIEWPORT_WIDTHS } from './types'; // eslint-disable-line no-duplicate-imports
import {
  buildBackgroundCSS,
  buildSvgPatternStyle,
  buildNoiseStyle,
  getNavStyle,
  getFooterStyle,
  getBarrierStyle,
  hslStr,
  hslStrAlpha,
  BLUEPRINT_CSS,
} from './previewStyles';
import PreviewToolbar from './PreviewToolbar';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import ContactPage from './pages/ContactPage';
import DashboardPage from './pages/DashboardPage';
import {
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
} from 'lucide-react';

// Real nav items from LandingHeader.tsx
const NAV_ITEMS = [
  { label: 'O nas', href: '/nasze-centrum' },
  { label: 'Zespół', href: '/zespol' },
  { label: 'Zabiegi', href: '/zabiegi' },
  { label: 'Dla pacjentów', href: '/dla-pacjentow' },
  { label: 'Cennik', href: '/cennik' },
  { label: 'Aktualności', href: '/aktualnosci' },
  { label: 'Galeria', href: '/galeria' },
  { label: 'Kontakt', href: '/kontakt' },
];

// Real footer links from Footer.tsx
const FOOTER_NAV = [
  { label: 'O nas', href: '/nasze-centrum' },
  { label: 'Zabiegi', href: '/zabiegi' },
  { label: 'Dla pacjentów', href: '/dla-pacjentow' },
  { label: 'Cennik', href: '/cennik' },
  { label: 'Kontakt', href: '/kontakt' },
];

const FOOTER_PROCEDURES = ['Augmentation', 'Liposuction', 'Rhinoplasty', 'Facelift'];

const NOISE_KEYFRAMES = '@keyframes noiseShift { 0% { transform: translate(0,0); } 20% { transform: translate(-2%,1%); } 40% { transform: translate(1%,-2%); } 60% { transform: translate(-1%,2%); } 80% { transform: translate(2%,-1%); } 100% { transform: translate(0,0); } }';

function shouldShow(focusTarget: FocusTarget, component: string): boolean {
  if (focusTarget === 'none') return true;
  return focusTarget === component;
}

function PageContent({ theme, page }: { theme: ThemeConfig; page: string }) {
  switch (page) {
    case 'home':
      return <HomePage theme={theme} />;
    case 'about':
      return <AboutPage theme={theme} />;
    case 'services':
      return <ServicesPage theme={theme} />;
    case 'contact':
      return <ContactPage theme={theme} />;
    case 'dashboard':
      return <DashboardPage theme={theme} />;
    default:
      return <HomePage theme={theme} />;
  }
}

function PreviewNavbar({ theme, focusTarget }: { theme: ThemeConfig; focusTarget: FocusTarget }) {
  if (!shouldShow(focusTarget, 'navbar')) return null;
  const navStyle = getNavStyle(theme);
  const barrier = getBarrierStyle(theme);

  return (
    <nav
      data-bp="nav"
      className="sticky top-0 z-20 border-b px-3 py-2.5 bp-padding bp-margin"
      style={navStyle}
    >
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold shrink-0" style={barrier}>
          AMC
        </span>
        <div className="flex-1 flex items-center gap-1 overflow-x-auto scrollbar-none">
          {NAV_ITEMS.map((item) => (
            <span
              key={item.href}
              className="text-[8px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap cursor-pointer transition-colors hover:opacity-80"
              style={{ color: hslStr(theme.components.navbar.text) }}
            >
              {item.label}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex gap-0.5">
            {['🇵🇱', '🇬🇧', '🇩🇪'].map((flag, i) => (
              <span
                key={flag}
                className="text-[8px] px-1 py-0.5 rounded-full cursor-pointer"
                style={{
                  backgroundColor: i === 0 ? hslStr(theme.colors.primary) : 'transparent',
                  opacity: i === 0 ? 1 : 0.5,
                }}
              >
                {flag}
              </span>
            ))}
          </div>
          <button
            className="px-2 py-1 rounded-full text-[7px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: hslStrAlpha(theme.colors.primary, 0.8),
              color: hslStr(theme.colors.primaryForeground),
            }}
          >
            Umów wizytę
          </button>
        </div>
      </div>
    </nav>
  );
}

function PreviewFooter({ theme, focusTarget }: { theme: ThemeConfig; focusTarget: FocusTarget }) {
  if (!shouldShow(focusTarget, 'footer')) return null;
  const footerStyle = getFooterStyle(theme);
  const barrier = getBarrierStyle(theme);

  return (
    <footer
      data-bp="footer"
      className="px-5 py-5 border-t mt-auto bp-padding bp-margin"
      style={footerStyle}
    >
      {/* 4-column grid mirroring Footer.tsx */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        {/* Brand */}
        <div>
          <span className="text-xs font-bold block mb-2" style={barrier}>
            Art Medical Center
          </span>
          <p className="text-[8px] opacity-50 leading-relaxed mb-2">
            Klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie.
          </p>
          <div className="flex gap-1.5">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: hslStrAlpha(theme.colors.background, 0.5) }}
            >
              <Facebook className="w-3 h-3 opacity-60" />
            </div>
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: hslStrAlpha(theme.colors.background, 0.5) }}
            >
              <Instagram className="w-3 h-3 opacity-60" />
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div>
          <span className="text-[8px] font-bold uppercase tracking-wider block mb-2 opacity-70">Nawigacja</span>
          <div className="space-y-1">
            {FOOTER_NAV.map((item) => (
              <span key={item.href} className="text-[8px] block opacity-60 cursor-pointer hover:opacity-100">
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {/* Procedures */}
        <div>
          <span className="text-[8px] font-bold uppercase tracking-wider block mb-2 opacity-70">Zabiegi</span>
          <div className="space-y-1">
            {FOOTER_PROCEDURES.map((proc) => (
              <span key={proc} className="text-[8px] block opacity-60 cursor-pointer hover:opacity-100">
                {proc}
              </span>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div>
          <span className="text-[8px] font-bold uppercase tracking-wider block mb-2 opacity-70">Kontakt</span>
          <div className="space-y-1.5">
            <div className="flex items-start gap-1">
              <MapPin className="w-2.5 h-2.5 mt-0.5 shrink-0 opacity-60" />
              <span className="text-[7px] opacity-60 leading-tight">ul. Unii Lubelskiej 1, 71-252 Szczecin</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone className="w-2.5 h-2.5 shrink-0 opacity-60" />
              <span className="text-[7px] opacity-60">+48 91 488 72 82</span>
            </div>
            <div className="flex items-center gap-1">
              <Mail className="w-2.5 h-2.5 shrink-0 opacity-60" />
              <span className="text-[7px] opacity-60">recepcja@artmedicalcenter.pl</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: hslStrAlpha(theme.colors.border, 0.3) }}>
        <p className="text-[8px] opacity-40">
          © {new Date().getFullYear()} Art Medical Center. Wszelkie prawa zastrzeżone.
        </p>
        <div className="flex gap-3">
          <span className="text-[7px] opacity-40 uppercase tracking-wider cursor-pointer">Polityka prywatności</span>
          <span className="text-[7px] opacity-40 uppercase tracking-wider cursor-pointer">Regulamin</span>
        </div>
      </div>
    </footer>
  );
}

export default function MultiPagePreview() {
  const { theme, draftTheme, isEditMode } = useThemeConfig();
  const previewTheme = isEditMode ? draftTheme : theme;
  const scrollRef = useRef<HTMLDivElement>(null);

  const [previewState, setPreviewState] = useState<PreviewState>({
    activePage: 'home',
    viewport: 'desktop',
    blueprintMode: false,
    focusTarget: 'none',
  });

  // Scroll to top on page change
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [previewState.activePage]);

  const bgStyle = useMemo(() => buildBackgroundCSS(previewTheme), [previewTheme]);
  const svgPatternStyle = useMemo(() => buildSvgPatternStyle(previewTheme), [previewTheme]);
  const noiseStyle = useMemo(() => buildNoiseStyle(previewTheme), [previewTheme]);

  const viewportWidth = VIEWPORT_WIDTHS[previewState.viewport];
  const isFocused = previewState.focusTarget !== 'none';

  // Determine which page sections to show based on focus
  const showNavbar = shouldShow(previewState.focusTarget, 'navbar');
  const showFooter = shouldShow(previewState.focusTarget, 'footer');
  const showContent = previewState.focusTarget === 'none' ||
    ['hero', 'cards', 'sidebar', 'form', 'table'].includes(previewState.focusTarget);

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-xl border border-gray-700/50">
      {/* Toolbar */}
      <div className="px-3 py-2 bg-gray-900/80 border-b border-gray-800 shrink-0">
        <PreviewToolbar state={previewState} onChange={setPreviewState} />
      </div>

      {/* Viewport Container */}
      <div className="flex-1 flex items-start justify-center overflow-hidden bg-gray-950/50 p-2">
        <div
          className="h-full flex flex-col transition-all duration-300 ease-out"
          style={{
            width: viewportWidth ? `${viewportWidth}px` : '100%',
            maxWidth: '100%',
            ...(viewportWidth ? {
              borderLeft: '1px solid rgba(107, 114, 128, 0.3)',
              borderRight: '1px solid rgba(107, 114, 128, 0.3)',
              borderRadius: previewState.viewport === 'mobile' ? '20px' : previewState.viewport === 'tablet' ? '12px' : '0',
              overflow: 'hidden',
            } : {}),
          }}
        >
          {/* Viewport label */}
          {viewportWidth && (
            <div className="text-center py-1 bg-gray-900/80 text-[9px] text-gray-500 font-mono shrink-0">
              {viewportWidth}px — {previewState.viewport}
            </div>
          )}

          {/* Injected styles */}
          <style>{NOISE_KEYFRAMES}</style>
          {previewState.blueprintMode && <style>{BLUEPRINT_CSS}</style>}

          {/* Focus isolation dimming style */}
          {isFocused && (
            <style>{`
              .preview-focus-dim > section:not([data-bp="${previewState.focusTarget}"]) {
                opacity: 0.15;
                pointer-events: none;
                filter: grayscale(0.8);
                transition: opacity 0.3s, filter 0.3s;
              }
              .preview-focus-dim > section[data-bp="${previewState.focusTarget}"] {
                ring: 2px solid rgba(168, 85, 247, 0.4);
                border-radius: 12px;
                box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.3), 0 0 20px rgba(168, 85, 247, 0.1);
                transition: box-shadow 0.3s;
              }
            `}</style>
          )}

          {/* Preview Frame */}
          <div
            ref={scrollRef}
            className={`flex-1 overflow-y-auto relative ${previewState.blueprintMode ? 'blueprint-mode' : ''}`}
            style={bgStyle}
          >
            {/* Background overlays */}
            {svgPatternStyle && (
              <div className="absolute inset-0 pointer-events-none" style={svgPatternStyle} />
            )}
            {noiseStyle && (
              <div className="absolute inset-0 pointer-events-none" style={noiseStyle} />
            )}

            {/* Navbar */}
            {showNavbar && <PreviewNavbar theme={previewTheme} focusTarget={previewState.focusTarget} />}

            {/* Page Content */}
            {showContent && (
              <div className={isFocused ? 'preview-focus-dim' : ''}>
                <PageContent theme={previewTheme} page={previewState.activePage} />
              </div>
            )}

            {/* Footer */}
            {showFooter && <PreviewFooter theme={previewTheme} focusTarget={previewState.focusTarget} />}
          </div>
        </div>
      </div>
    </div>
  );
}
