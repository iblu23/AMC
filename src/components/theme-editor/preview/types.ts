export type PreviewPage = 'home' | 'about' | 'services' | 'contact' | 'dashboard';
export type ViewportSize = 'desktop' | 'tablet' | 'mobile';
export type FocusTarget = 'none' | 'navbar' | 'hero' | 'cards' | 'footer' | 'sidebar' | 'form' | 'table';

export interface PreviewState {
  activePage: PreviewPage;
  viewport: ViewportSize;
  blueprintMode: boolean;
  focusTarget: FocusTarget;
}

export const VIEWPORT_WIDTHS: Record<ViewportSize, number | null> = {
  desktop: null,
  tablet: 768,
  mobile: 375,
};

export const PAGE_LABELS: Record<PreviewPage, string> = {
  home: 'Home',
  about: 'About',
  services: 'Services',
  contact: 'Contact',
  dashboard: 'Dashboard',
};

export const FOCUS_LABELS: Record<FocusTarget, string> = {
  none: 'Full Page',
  navbar: 'Navbar',
  hero: 'Hero Section',
  cards: 'Cards',
  footer: 'Footer',
  sidebar: 'Sidebar',
  form: 'Form',
  table: 'Table',
};
