import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { ThemeConfig } from '@/types/theme';
import {
  type SpacingTokens,
  DEFAULT_SPACING,
} from '@/utils/designTokenSync';
import type { LuxuryTone } from '@/data/siteMapHierarchy';

interface ThemeEditorState {
  // Core theme states
  theme: ThemeConfig;
  draftTheme: ThemeConfig;
  committedTheme: ThemeConfig;
  
  // Editor states
  isEditMode: boolean;
  isDraftDirty: boolean;
  hoveredElement: string | null;
  selectedElement: string | null;
  
  // Precision controls
  precisionMode: boolean;
  shiftPressed: boolean;
  
  // HUD states
  showSpecHUD: boolean;
  hudPosition: { x: number; y: number } | null;
  hudValues: Record<string, any>;
  
  // Blueprint/Minimap
  showBlueprint: boolean;
  blueprintHighlight: string | null;
  
  // Unified Design Token System
  spacingTokens: SpacingTokens;
  autoTokenSync: boolean;   // Auto-sync primary → derived tokens
  autoWCAG: boolean;        // Auto-enforce WCAG on bg change
  lastBridgeTimestamp: number; // Track last THEME_UPDATE sent
  
  // Page Section Orchestrator
  selectedPageId: string | null;
  selectedSectionId: string | null;
  selectedObjectId: string | null;
  activeLuxuryTone: LuxuryTone | null;
  orchestratorRoute: string;
  
  // Actions
  updateTheme: (updater: (theme: ThemeConfig) => ThemeConfig) => void;
  updateDraftTheme: (updater: (theme: ThemeConfig) => ThemeConfig) => void;
  setHoveredElement: (element: string | null) => void;
  setSelectedElement: (element: string | null) => void;
  setPrecisionMode: (enabled: boolean) => void;
  setShiftPressed: (pressed: boolean) => void;
  setShowSpecHUD: (show: boolean) => void;
  updateHUDPosition: (pos: { x: number; y: number } | null) => void;
  updateHUDValues: (values: Record<string, any>) => void;
  setShowBlueprint: (show: boolean) => void;
  setBlueprintHighlight: (element: string | null) => void;
  commitDraft: () => void;
  discardDraft: () => void;
  
  // Unified Design Token Actions
  setSpacingTokens: (tokens: Partial<SpacingTokens>) => void;
  setAutoTokenSync: (enabled: boolean) => void;
  setAutoWCAG: (enabled: boolean) => void;
  notifyBridgeUpdate: () => void;
  
  // Orchestrator Actions
  setSelectedPageId: (id: string | null) => void;
  setSelectedSectionId: (id: string | null) => void;
  setSelectedObjectId: (id: string | null) => void;
  setActiveLuxuryTone: (tone: LuxuryTone | null) => void;
  setOrchestratorRoute: (route: string) => void;
}

export const useThemeEditorStore = create<ThemeEditorState>()(
  subscribeWithSelector((set) => ({
    theme: {} as ThemeConfig,
    draftTheme: {} as ThemeConfig,
    committedTheme: {} as ThemeConfig,
    
    isEditMode: false,
    isDraftDirty: false,
    hoveredElement: null,
    selectedElement: null,
    
    precisionMode: false,
    shiftPressed: false,
    
    showSpecHUD: false,
    hudPosition: null,
    hudValues: {},
    
    showBlueprint: false,
    blueprintHighlight: null,
    
    // Unified Design Token defaults
    spacingTokens: DEFAULT_SPACING,
    autoTokenSync: true,
    autoWCAG: true,
    lastBridgeTimestamp: 0,
    
    // Orchestrator defaults
    selectedPageId: null,
    selectedSectionId: null,
    selectedObjectId: null,
    activeLuxuryTone: null,
    orchestratorRoute: '/',
    
    updateTheme: (updater) => set(state => ({
      theme: updater(state.theme)
    })),
    
    updateDraftTheme: (updater) => set(state => ({
      draftTheme: updater(state.draftTheme),
      isDraftDirty: true
    })),
    
    setHoveredElement: (element) => set({ hoveredElement: element }),
    setSelectedElement: (element) => set({ selectedElement: element }),
    setPrecisionMode: (enabled) => set({ precisionMode: enabled }),
    setShiftPressed: (pressed) => set({ shiftPressed: pressed }),
    setShowSpecHUD: (show) => set({ showSpecHUD: show }),
    updateHUDPosition: (pos) => set({ hudPosition: pos }),
    updateHUDValues: (values) => set({ hudValues: values }),
    setShowBlueprint: (show) => set({ showBlueprint: show }),
    setBlueprintHighlight: (element) => set({ blueprintHighlight: element }),
    
    commitDraft: () => set(state => ({
      theme: state.draftTheme,
      committedTheme: state.draftTheme,
      isDraftDirty: false
    })),
    
    discardDraft: () => set(state => ({
      draftTheme: state.committedTheme,
      isDraftDirty: false
    })),
    
    // Unified Design Token Actions
    setSpacingTokens: (tokens) => set(state => ({
      spacingTokens: { ...state.spacingTokens, ...tokens }
    })),
    setAutoTokenSync: (enabled) => set({ autoTokenSync: enabled }),
    setAutoWCAG: (enabled) => set({ autoWCAG: enabled }),
    notifyBridgeUpdate: () => set({ lastBridgeTimestamp: Date.now() }),
    
    // Orchestrator Actions
    setSelectedPageId: (id) => set({ selectedPageId: id }),
    setSelectedSectionId: (id) => set({ selectedSectionId: id }),
    setSelectedObjectId: (id) => set({ selectedObjectId: id }),
    setActiveLuxuryTone: (tone) => set({ activeLuxuryTone: tone }),
    setOrchestratorRoute: (route) => set({ orchestratorRoute: route }),
  }))
);

// Keyboard event listeners
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') {
      useThemeEditorStore.getState().setShiftPressed(true);
      useThemeEditorStore.getState().setPrecisionMode(true);
    }
  });
  
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') {
      useThemeEditorStore.getState().setShiftPressed(false);
      useThemeEditorStore.getState().setPrecisionMode(false);
    }
  });
}
