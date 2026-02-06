import { createContext, useContext, useCallback, useEffect, useState, useMemo, useRef } from 'react';
import type { ThemeConfig, ExportFormat } from '@/types/theme';
import { themePresets, getDefaultTheme, presetList as hardcodedPresetList } from '@/data/themePresets';
import { hslToCssVar, hslToHex, hslToRgb } from '@/utils/themeContrast';

const STORAGE_KEY = 'amc-theme-config';
const ACTIVE_PRESET_KEY = 'amc-active-preset';

export interface PresetListItem {
  id: string;
  name: string;
  description: string;
  isBuiltin: boolean;
}

interface ThemeConfigContextValue {
  theme: ThemeConfig;
  activePresetId: string;
  presets: PresetListItem[];
  presetsLoading: boolean;
  setTheme: (theme: ThemeConfig) => void;
  updateTheme: (updater: (prev: ThemeConfig) => ThemeConfig) => void;
  applyPreset: (presetId: string) => void;
  resetToDefault: () => void;
  exportTheme: (format: ExportFormat) => string;
  importTheme: (json: string) => boolean;
  saveCurrentAsPreset: (presetId: string, name: string, description?: string) => Promise<boolean>;
  updatePresetOnBackend: (presetId: string) => Promise<boolean>;
  deletePreset: (presetId: string) => Promise<boolean>;
  refreshPresets: () => Promise<void>;
}

const ThemeConfigContext = createContext<ThemeConfigContextValue | null>(null);

function loadThemeFromStorage(): { theme: ThemeConfig; presetId: string } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const presetId = localStorage.getItem(ACTIVE_PRESET_KEY) || 'light';
    if (stored) {
      return { theme: JSON.parse(stored), presetId };
    }
  } catch {
    // ignore parse errors
  }
  return { theme: getDefaultTheme(), presetId: 'light' };
}

function saveThemeToStorage(theme: ThemeConfig, presetId: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    localStorage.setItem(ACTIVE_PRESET_KEY, presetId);
  } catch {
    // storage full or unavailable
  }
}

// Inject CSS variables into :root
function injectCSSVariables(theme: ThemeConfig) {
  const root = document.documentElement;
  const s = root.style;

  // Core palette
  s.setProperty('--background', hslToCssVar(theme.colors.background));
  s.setProperty('--foreground', hslToCssVar(theme.colors.foreground));
  s.setProperty('--primary', hslToCssVar(theme.colors.primary));
  s.setProperty('--primary-foreground', hslToCssVar(theme.colors.primaryForeground));
  s.setProperty('--secondary', hslToCssVar(theme.colors.secondary));
  s.setProperty('--secondary-foreground', hslToCssVar(theme.colors.secondaryForeground));
  s.setProperty('--accent', hslToCssVar(theme.colors.accent));
  s.setProperty('--accent-foreground', hslToCssVar(theme.colors.accentForeground));
  s.setProperty('--warm', hslToCssVar(theme.colors.warm));
  s.setProperty('--warm-foreground', hslToCssVar(theme.colors.warmForeground));
  s.setProperty('--muted', hslToCssVar(theme.colors.muted));
  s.setProperty('--muted-foreground', hslToCssVar(theme.colors.mutedForeground));
  s.setProperty('--border', hslToCssVar(theme.colors.border));
  s.setProperty('--card', hslToCssVar(theme.colors.card));
  s.setProperty('--card-foreground', hslToCssVar(theme.colors.cardForeground));

  // Semantic colors
  s.setProperty('--success', hslToCssVar(theme.semantic.success));
  s.setProperty('--success-foreground', hslToCssVar(theme.semantic.successForeground));
  s.setProperty('--warning', hslToCssVar(theme.semantic.warning));
  s.setProperty('--warning-foreground', hslToCssVar(theme.semantic.warningForeground));
  s.setProperty('--error', hslToCssVar(theme.semantic.error));
  s.setProperty('--error-foreground', hslToCssVar(theme.semantic.errorForeground));
  s.setProperty('--info', hslToCssVar(theme.semantic.info));
  s.setProperty('--info-foreground', hslToCssVar(theme.semantic.infoForeground));

  // Surface tokens
  s.setProperty('--surface-base-opacity', String(theme.surfaces.baseLayer.opacity));
  s.setProperty('--surface-elevated-opacity', String(theme.surfaces.elevatedPanel.opacity));
  s.setProperty('--surface-elevated-blur', `${theme.surfaces.elevatedPanel.blur}px`);
  s.setProperty('--surface-glass-opacity', String(theme.surfaces.glassmorphism.opacity));
  s.setProperty('--surface-glass-blur', `${theme.surfaces.glassmorphism.blur}px`);
  s.setProperty('--surface-glass-border-opacity', String(theme.surfaces.glassmorphism.borderOpacity));
  s.setProperty('--surface-glass-saturation', String(theme.surfaces.glassmorphism.saturation));

  // Component tokens
  s.setProperty('--navbar-bg', hslToCssVar(theme.components.navbar.background));
  s.setProperty('--navbar-bg-opacity', String(theme.components.navbar.backgroundOpacity));
  s.setProperty('--navbar-blur', `${theme.components.navbar.blur}px`);
  s.setProperty('--navbar-text', hslToCssVar(theme.components.navbar.text));
  s.setProperty('--navbar-border', hslToCssVar(theme.components.navbar.borderColor));

  s.setProperty('--footer-bg', hslToCssVar(theme.components.footer.background));
  s.setProperty('--footer-bg-opacity', String(theme.components.footer.backgroundOpacity));
  s.setProperty('--footer-text', hslToCssVar(theme.components.footer.text));

  s.setProperty('--card-bg', hslToCssVar(theme.components.cards.background));
  s.setProperty('--card-bg-opacity', String(theme.components.cards.backgroundOpacity));
  s.setProperty('--card-border', hslToCssVar(theme.components.cards.borderColor));

  // Stateful tokens
  s.setProperty('--hover-brightness', String(theme.stateful.hover.brightness));
  s.setProperty('--hover-scale', String(theme.stateful.hover.scale));
  s.setProperty('--active-brightness', String(theme.stateful.active.brightness));
  s.setProperty('--active-scale', String(theme.stateful.active.scale));
  s.setProperty('--focus-ring-color', hslToCssVar(theme.stateful.focus.ringColor));
  s.setProperty('--focus-ring-width', `${theme.stateful.focus.ringWidth}px`);
  s.setProperty('--focus-ring-offset', `${theme.stateful.focus.ringOffset}px`);

  // 3D Premium Background tokens
  if (theme.premiumBackground) {
    const pb = theme.premiumBackground;
    s.setProperty('--premium-bg-light', hslToHex(pb.colorLight));
    s.setProperty('--premium-bg-mid', hslToHex(pb.colorMid));
    s.setProperty('--premium-bg-dark', hslToHex(pb.colorDark));
    s.setProperty('--premium-bg-warm', hslToHex(pb.colorWarm));
    s.setProperty('--premium-bg-opacity', String(pb.opacity));
    s.setProperty('--premium-bg-fallback-from', hslToHex(pb.fallbackGradient.from));
    s.setProperty('--premium-bg-fallback-via', hslToHex(pb.fallbackGradient.via));
    s.setProperty('--premium-bg-fallback-to', hslToHex(pb.fallbackGradient.to));
  }

  // RGB values for rgba() usage
  const primaryRgb = hslToRgb(theme.colors.primary);
  s.setProperty('--primary-rgb', `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`);
  s.setProperty('--primary-shadow', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.5)`);
  const warmRgb = hslToRgb(theme.colors.warm);
  s.setProperty('--warm-rgb', `${warmRgb.r}, ${warmRgb.g}, ${warmRgb.b}`);

  // Typography tokens
  s.setProperty('--heading-color', hslToCssVar(theme.typography.headingColor));
  s.setProperty('--body-color', hslToCssVar(theme.typography.bodyColor));
  s.setProperty('--link-color', hslToCssVar(theme.typography.linkColor));
  s.setProperty('--link-hover-color', hslToCssVar(theme.typography.linkHoverColor));

  if (theme.typography.textShadow.enabled) {
    const ts = theme.typography.textShadow;
    const tsHex = hslToHex(ts.color);
    s.setProperty('--text-shadow', `${ts.x}px ${ts.y}px ${ts.blur}px ${tsHex}`);
  } else {
    s.setProperty('--text-shadow', 'none');
  }

  // Auto-adjusting font-weight: toggle class based on background lightness
  // Dark backgrounds (l < 40) get bolder weights for WCAG readability
  // Light backgrounds get thinner, more elegant weights
  const bgLightness = theme.colors.background.l;
  if (bgLightness < 40) {
    root.classList.add('theme-dark-bg');
    root.classList.remove('theme-light-bg');
  } else {
    root.classList.add('theme-light-bg');
    root.classList.remove('theme-dark-bg');
  }
}

function generateCSSExport(theme: ThemeConfig): string {
  const lines: string[] = [
    `/* Theme: ${theme.name} */`,
    `/* Generated by AMC Theme Configuration Engine */`,
    `/* Version: ${theme.version} */`,
    '',
    ':root {',
  ];

  const addVar = (name: string, value: string) => lines.push(`  ${name}: ${value};`);

  addVar('--background', hslToCssVar(theme.colors.background));
  addVar('--foreground', hslToCssVar(theme.colors.foreground));
  addVar('--primary', hslToCssVar(theme.colors.primary));
  addVar('--primary-foreground', hslToCssVar(theme.colors.primaryForeground));
  addVar('--secondary', hslToCssVar(theme.colors.secondary));
  addVar('--secondary-foreground', hslToCssVar(theme.colors.secondaryForeground));
  addVar('--accent', hslToCssVar(theme.colors.accent));
  addVar('--accent-foreground', hslToCssVar(theme.colors.accentForeground));
  addVar('--warm', hslToCssVar(theme.colors.warm));
  addVar('--warm-foreground', hslToCssVar(theme.colors.warmForeground));
  addVar('--muted', hslToCssVar(theme.colors.muted));
  addVar('--muted-foreground', hslToCssVar(theme.colors.mutedForeground));
  addVar('--border', hslToCssVar(theme.colors.border));
  addVar('--card', hslToCssVar(theme.colors.card));
  addVar('--card-foreground', hslToCssVar(theme.colors.cardForeground));
  lines.push('');
  addVar('--success', hslToCssVar(theme.semantic.success));
  addVar('--success-foreground', hslToCssVar(theme.semantic.successForeground));
  addVar('--warning', hslToCssVar(theme.semantic.warning));
  addVar('--warning-foreground', hslToCssVar(theme.semantic.warningForeground));
  addVar('--error', hslToCssVar(theme.semantic.error));
  addVar('--error-foreground', hslToCssVar(theme.semantic.errorForeground));
  addVar('--info', hslToCssVar(theme.semantic.info));
  addVar('--info-foreground', hslToCssVar(theme.semantic.infoForeground));
  lines.push('');
  const pRgb = hslToRgb(theme.colors.primary);
  addVar('--primary-rgb', `${pRgb.r}, ${pRgb.g}, ${pRgb.b}`);
  addVar('--primary-shadow', `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, 0.5)`);
  const wRgb = hslToRgb(theme.colors.warm);
  addVar('--warm-rgb', `${wRgb.r}, ${wRgb.g}, ${wRgb.b}`);

  lines.push('}');
  return lines.join('\n');
}

// Backend preset cache: presetId -> ThemeConfig
const backendPresetsCache = new Map<string, ThemeConfig>();

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('admin_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export function ThemeConfigProvider({ children }: { children: React.ReactNode }) {
  const [initialData] = useState(() => loadThemeFromStorage());
  const [theme, setThemeState] = useState<ThemeConfig>(() => initialData.theme);
  const [activePresetId, setActivePresetId] = useState<string>(
    () => initialData.presetId
  );
  const [presets, setPresets] = useState<PresetListItem[]>(() =>
    hardcodedPresetList.map(p => ({ id: p.id, name: p.name, description: p.description, isBuiltin: true }))
  );
  const [presetsLoading, setPresetsLoading] = useState(true);
  const didFetch = useRef(false);

  // Load presets from backend on mount
  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;

    const loadPresets = async () => {
      try {
        const res = await fetch('/api/settings/theme-presets');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            const items: PresetListItem[] = json.data.map((p: { presetId: string; name: string; description: string; isBuiltin: boolean; config: ThemeConfig }) => ({
              id: p.presetId,
              name: p.name,
              description: p.description,
              isBuiltin: p.isBuiltin,
            }));
            setPresets(items);

            // Cache all preset configs
            backendPresetsCache.clear();
            for (const p of json.data) {
              backendPresetsCache.set(p.presetId, p.config as ThemeConfig);
            }
          }
        }
      } catch {
        // Fall back to hardcoded presets (already set as default)
      } finally {
        setPresetsLoading(false);
      }
    };

    loadPresets();
  }, []);

  // Inject CSS variables whenever theme changes
  useEffect(() => {
    injectCSSVariables(theme);
  }, [theme]);

  // Persist to localStorage
  useEffect(() => {
    saveThemeToStorage(theme, activePresetId);
  }, [theme, activePresetId]);

  const setTheme = useCallback((newTheme: ThemeConfig) => {
    setThemeState(newTheme);
    setActivePresetId('custom');
  }, []);

  const updateTheme = useCallback((updater: (prev: ThemeConfig) => ThemeConfig) => {
    setThemeState((prev) => {
      const next = updater(prev);
      return next;
    });
    setActivePresetId('custom');
  }, []);

  const applyPreset = useCallback((presetId: string) => {
    // Try backend cache first, then hardcoded fallback
    const config = backendPresetsCache.get(presetId) || themePresets[presetId as keyof typeof themePresets];
    if (config) {
      setThemeState(structuredClone(config));
      setActivePresetId(presetId);
    }
  }, []);

  const resetToDefault = useCallback(() => {
    setThemeState(getDefaultTheme());
    setActivePresetId('light');
  }, []);

  const exportTheme = useCallback(
    (format: ExportFormat): string => {
      if (format === 'json') {
        return JSON.stringify(theme, null, 2);
      }
      return generateCSSExport(theme);
    },
    [theme]
  );

  const importTheme = useCallback((json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as ThemeConfig;
      if (parsed.colors && parsed.semantic && parsed.surfaces) {
        setThemeState(parsed);
        setActivePresetId('custom');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const refreshPresets = useCallback(async () => {
    try {
      const res = await fetch('/api/settings/theme-presets');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const items: PresetListItem[] = json.data.map((p: { presetId: string; name: string; description: string; isBuiltin: boolean; config: ThemeConfig }) => ({
            id: p.presetId,
            name: p.name,
            description: p.description,
            isBuiltin: p.isBuiltin,
          }));
          setPresets(items);
          backendPresetsCache.clear();
          for (const p of json.data) {
            backendPresetsCache.set(p.presetId, p.config as ThemeConfig);
          }
        }
      }
    } catch {
      // silent
    }
  }, []);

  const saveCurrentAsPreset = useCallback(async (presetId: string, name: string, description?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings/theme-presets', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ presetId, name, description, config: theme }),
      });
      if (res.ok) {
        await refreshPresets();
        setActivePresetId(presetId);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [theme, refreshPresets]);

  const updatePresetOnBackend = useCallback(async (presetId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/settings/theme-presets/${presetId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ config: theme }),
      });
      if (res.ok) {
        backendPresetsCache.set(presetId, structuredClone(theme));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [theme]);

  const deletePresetFn = useCallback(async (presetId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/settings/theme-presets/${presetId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        backendPresetsCache.delete(presetId);
        await refreshPresets();
        if (activePresetId === presetId) {
          resetToDefault();
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [activePresetId, refreshPresets, resetToDefault]);

  const value = useMemo<ThemeConfigContextValue>(
    () => ({
      theme,
      activePresetId,
      presets,
      presetsLoading,
      setTheme,
      updateTheme,
      applyPreset,
      resetToDefault,
      exportTheme,
      importTheme,
      saveCurrentAsPreset,
      updatePresetOnBackend,
      deletePreset: deletePresetFn,
      refreshPresets,
    }),
    [theme, activePresetId, presets, presetsLoading, setTheme, updateTheme, applyPreset, resetToDefault, exportTheme, importTheme, saveCurrentAsPreset, updatePresetOnBackend, deletePresetFn, refreshPresets]
  );

  return <ThemeConfigContext.Provider value={value}>{children}</ThemeConfigContext.Provider>;
}

export function useThemeConfig(): ThemeConfigContextValue {
  const ctx = useContext(ThemeConfigContext);
  if (!ctx) {
    throw new Error('useThemeConfig must be used within a ThemeConfigProvider');
  }
  return ctx;
}
