/**
 * IframePreview - Live preview component using postMessage bridge
 * 
 * Displays the app in an iframe and communicates theme updates via postMessage.
 * Shows connection status and provides test utilities for verifying the bridge.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import type { ThemeBridgeMessage } from '@/hooks/useThemeBridge';
import { NAVIGATION_ITEMS, SITE_PAGES, buildCSSTargetLookup, type CSSTargetLookupEntry, type SitePage } from '@/data/siteMapHierarchy';
import {
  injectCSSVariables,
  createThemeBroadcastChannel,
  type ThemeOrchestratorMessage,
  type ObjectHighlightMeta,
} from '@/utils/oklchStyleResolver';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Monitor,
  Smartphone,
  Tablet,
  TestTube2,
  CheckCircle2,
  XCircle,
  Loader2,
  Rocket,
  Check,
  Undo2,
  Navigation,
  ChevronDown,
  Target,
  Eye,
  Crosshair,
  Layers,
} from 'lucide-react';

type Viewport = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTHS: Record<Viewport, number | null> = {
  desktop: null,
  tablet: 768,
  mobile: 375,
};

interface BridgeStatus {
  connected: boolean;
  lastUpdate: number | null;
  lastAck: number | null;
  updateCount: number;
  ackCount: number;
}

// Inject highlight styles into iframe document (shared by single-select and show-all modes)
function ensureHighlightStyles(doc: Document) {
  if (doc.getElementById('orchestrator-highlight-styles')) return;
  const hlStyle = doc.createElement('style');
  hlStyle.id = 'orchestrator-highlight-styles';
  hlStyle.textContent = `
    .orchestrator-object-highlight {
      outline: 2px dashed rgba(251,191,36,0.85) !important;
      outline-offset: 3px !important;
      background-color: rgba(251,191,36,0.06) !important;
      transition: outline 0.2s ease, background-color 0.2s ease !important;
      position: relative !important;
    }
    .orchestrator-object-highlight::before {
      content: attr(data-orch-label);
      position: absolute;
      top: -22px;
      left: 0;
      z-index: 99998;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      font-weight: 600;
      color: #111;
      background: rgba(251,191,36,0.92);
      padding: 2px 8px;
      border-radius: 4px 4px 0 0;
      white-space: nowrap;
      pointer-events: none;
      line-height: 16px;
      letter-spacing: 0.02em;
    }
    .orchestrator-object-highlight::after {
      content: '';
      position: absolute;
      inset: -5px;
      border: 1px dotted rgba(251,191,36,0.5);
      border-radius: inherit;
      pointer-events: none;
      animation: orch-highlight-pulse 2s ease-in-out infinite;
    }
    @keyframes orch-highlight-pulse {
      0%, 100% { border-color: rgba(251,191,36,0.3); }
      50% { border-color: rgba(251,191,36,0.7); }
    }
    .orchestrator-highlight {
      outline: 2px solid rgba(139,92,246,0.5) !important;
      outline-offset: 4px !important;
    }
    /* Subtle all-objects highlight — thinner, lower opacity, no pulse */
    .orchestrator-all-highlight {
      outline: 1px dashed rgba(139,92,246,0.45) !important;
      outline-offset: 2px !important;
      transition: outline 0.2s ease, background-color 0.2s ease !important;
      position: relative !important;
    }
    .orchestrator-all-highlight::before {
      content: attr(data-orch-label);
      position: absolute;
      top: -18px;
      left: 0;
      z-index: 99997;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 8px;
      font-weight: 600;
      color: #e9d5ff;
      background: rgba(88,28,135,0.85);
      padding: 1px 6px;
      border-radius: 3px 3px 0 0;
      white-space: nowrap;
      pointer-events: none;
      line-height: 14px;
      letter-spacing: 0.02em;
    }
    /* When hovering an all-highlight element, intensify it */
    .orchestrator-all-highlight:hover {
      outline: 2px dashed rgba(168,85,247,0.7) !important;
      outline-offset: 3px !important;
      background-color: rgba(168,85,247,0.04) !important;
    }
    .orchestrator-all-highlight:hover::before {
      background: rgba(88,28,135,0.95);
      font-size: 9px;
      padding: 2px 8px;
    }
  `;
  doc.head.appendChild(hlStyle);
}

export default function IframePreview() {
  const { theme, draftTheme, isEditMode, isDraftDirty, commitDraftToSite, exitEditMode, enterEditMode } = useThemeConfig();
  const { showBlueprint, setPreviewIframeRef } = useThemeEditorStore();
  const previewTheme = isEditMode ? draftTheme : theme;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Set iframe ref in store for Free-Move & Resize System
  useEffect(() => {
    setPreviewIframeRef(iframeRef);
    return () => setPreviewIframeRef(null);
  }, [setPreviewIframeRef]);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [currentRoute, setCurrentRoute] = useState('/');
  const [showNavDropdown, setShowNavDropdown] = useState(false);
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatus>({
    connected: false,
    lastUpdate: null,
    lastAck: null,
    updateCount: 0,
    ackCount: 0,
  });
  const [testResult, setTestResult] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [showAllObjects, setShowAllObjects] = useState(false);

  // Find the SitePage matching the current iframe route
  const findPageByRoute = useCallback((route: string): SitePage | undefined => {
    return SITE_PAGES.find(p => p.route === route);
  }, []);

  // Highlight ALL objects on the current page with subtle markers
  const highlightAllObjectsForPage = useCallback((route?: string) => {
    if (!iframeRef.current?.contentDocument) return;
    const doc = iframeRef.current.contentDocument;
    const page = findPageByRoute(route ?? currentRoute);
    if (!page) return;

    // Ensure highlight styles exist (injects both single-select and all-objects styles)
    ensureHighlightStyles(doc);

    // Remove any existing all-objects highlights
    doc.querySelectorAll('.orchestrator-all-highlight').forEach(el => {
      el.classList.remove('orchestrator-all-highlight');
      el.removeAttribute('data-orch-label');
    });

    // Apply subtle highlight to every object in every section of this page
    page.sections.forEach(section => {
      section.objects.forEach(obj => {
        obj.cssTargets.forEach(selector => {
          try {
            const elements = doc.querySelectorAll(selector);
            elements.forEach(el => {
              // Don't override a single-select highlight
              if (!el.classList.contains('orchestrator-object-highlight')) {
                el.classList.add('orchestrator-all-highlight');
                el.setAttribute('data-orch-label', obj.name);
              }
            });
          } catch (error) {
            // Invalid selector — skip
            console.error('Invalid selector:', error);
          }
        });
      });
    });
  }, [currentRoute]);

  // Remove all-objects highlights
  const clearAllObjectHighlights = useCallback(() => {
    if (!iframeRef.current?.contentDocument) return;
    const doc = iframeRef.current.contentDocument;
    doc.querySelectorAll('.orchestrator-all-highlight').forEach(el => {
      el.classList.remove('orchestrator-all-highlight');
      el.removeAttribute('data-orch-label');
    });
  }, []);

  // Initialize BroadcastChannel for orchestrator sync
  useEffect(() => {
    const channel = createThemeBroadcastChannel();
    broadcastChannelRef.current = channel;
    
    if (channel) {
      channel.onmessage = (event: MessageEvent<ThemeOrchestratorMessage>) => {
        const message = event.data;
        if (message.source === 'editor') {
          switch (message.type) {
            case 'PAGE_NAVIGATE':
              navigateToRoute(message.payload.route);
              break;
            case 'SECTION_FOCUS':
              highlightSectionInPreview(message.payload.dataBp);
              break;
            case 'OBJECT_HIGHLIGHT':
              highlightObjectsInPreview(message.payload.cssTargets, message.payload.meta);
              break;
            case 'TEXT_UPDATE':
              updateTextInPreview(message.payload.cssTargets, message.payload.textContent);
              break;
          }
        }
      };
    }
    
    return () => channel?.close();
  }, []);

  // Inject CSS variables into iframe when theme or spacing changes
  const { sectionSpacingMultiplier } = useThemeEditorStore();
  useEffect(() => {
    if (iframeRef.current && bridgeStatus.connected) {
      injectCSSVariables(previewTheme, iframeRef.current, sectionSpacingMultiplier);
    }
  }, [previewTheme, bridgeStatus.connected, sectionSpacingMultiplier]);

  // ─── Pick Mode (uses contentDocument directly — proven to work) ─────────
  const [pickMode, setPickMode] = useState(false);
  const pickLookupRef = useRef(buildCSSTargetLookup());

  const findMatchInDoc = useCallback((el: Element, doc: Document): CSSTargetLookupEntry | null => {
    const lookup = pickLookupRef.current;
    let current: Element | null = el;
    while (current && current !== doc.documentElement) {
      for (const entry of lookup) {
        try { if (current.matches(entry.cssTarget)) return entry; } catch { /* invalid selector */ }
      }
      current = current.parentElement;
    }
    for (const entry of lookup) {
      try { if (el.closest(entry.cssTarget)) return entry; } catch { /* invalid selector */ }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!pickMode) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let doc: Document | null = null;
    let attached = false;
    let retryTimer: ReturnType<typeof setTimeout>;

    const tryAttach = () => {
      try { doc = iframe.contentDocument; } catch { return; }
      if (!doc?.body) { retryTimer = setTimeout(tryAttach, 300); return; }
      attached = true;
      doc.body.style.cursor = 'crosshair';

      doc.addEventListener('mousemove', onMove, true);
      doc.addEventListener('click', onClick, true);
    };

    const onMove = (e: MouseEvent) => {
      if (!doc) return;
      const match = findMatchInDoc(e.target as Element, doc);

      // Remove old highlights and labels
      doc.querySelectorAll('.pick-highlight').forEach(el => {
        (el as HTMLElement).style.outline = '';
        (el as HTMLElement).style.outlineOffset = '';
        el.removeAttribute('data-orch-label');
        el.classList.remove('pick-highlight');
        el.classList.remove('orchestrator-object-highlight');
      });
      // Add highlight to matched element with label
      if (match) {
        // Ensure highlight styles are injected
        ensureHighlightStyles(doc);
        let h: Element | null = e.target as Element;
        while (h && h !== doc.documentElement) {
          try {
            if (h.matches(match.cssTarget)) {
              h.classList.add('pick-highlight');
              h.classList.add('orchestrator-object-highlight');
              h.setAttribute('data-orch-label', match.objectName);
              break;
            }
          } catch { /* invalid selector */ }
          h = h.parentElement;
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!doc) return;
      e.preventDefault();
      e.stopPropagation();
      const match = findMatchInDoc(e.target as Element, doc);
      if (match) {
        // Select in orchestrator tree — opens the working tooltip + editor
        window.dispatchEvent(new CustomEvent('orchestrator-pick', {
          detail: { pageId: match.pageId, sectionId: match.sectionId, objectId: match.objectId },
        }));
      }
    };

    tryAttach();

    return () => {
      clearTimeout(retryTimer);
      if (doc && attached) {
        doc.removeEventListener('mousemove', onMove, true);
        doc.removeEventListener('click', onClick, true);
        doc.querySelectorAll('.pick-highlight').forEach(el => {
          (el as HTMLElement).style.outline = '';
          (el as HTMLElement).style.outlineOffset = '';
          el.removeAttribute('data-orch-label');
          el.classList.remove('pick-highlight');
          el.classList.remove('orchestrator-object-highlight');
        });
        doc.body.style.cursor = '';
      }
    };
  }, [pickMode, bridgeStatus.connected, findMatchInDoc]);

  // Navigate iframe to a specific route
  const navigateToRoute = useCallback((route: string) => {
    if (iframeRef.current) {
      setCurrentRoute(route);
      iframeRef.current.src = route;
    }
  }, []);

  // Highlight a section in the preview using data-bp attribute
  const highlightSectionInPreview = useCallback((dataBp: string) => {
    if (!iframeRef.current?.contentDocument) return;
    
    const doc = iframeRef.current.contentDocument;
    
    // Remove existing highlights
    doc.querySelectorAll('.orchestrator-highlight').forEach(el => {
      el.classList.remove('orchestrator-highlight');
    });
    
    // Add highlight to matching section
    const section = doc.querySelector(`[data-bp="${dataBp}"]`);
    if (section) {
      section.classList.add('orchestrator-highlight');
      section.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  // ─── Drag Resize for Panels ─────────────────────────────────────────────────
  const dragStateRef = useRef<{
    active: boolean;
    axis: 'x' | 'y';
    startPos: number;
    startSize: number;
    element: HTMLElement;
    token: string;
  } | null>(null);

  const injectResizeHandles = useCallback((el: HTMLElement, doc: Document) => {
    // Remove any existing handles
    doc.querySelectorAll('.orch-resize-handle').forEach(h => h.remove());

    // Ensure resize styles exist
    if (!doc.getElementById('orch-resize-styles')) {
      const style = doc.createElement('style');
      style.id = 'orch-resize-styles';
      style.textContent = `
        .orch-resize-handle {
          position: absolute;
          z-index: 99999;
          background: rgba(251,191,36,0.6);
          transition: background 0.15s ease;
        }
        .orch-resize-handle:hover, .orch-resize-handle.active {
          background: rgba(251,191,36,0.9);
        }
        .orch-resize-handle-right {
          right: -4px;
          top: 10%;
          width: 6px;
          height: 80%;
          cursor: ew-resize;
          border-radius: 3px;
        }
        .orch-resize-handle-bottom {
          bottom: -4px;
          left: 10%;
          height: 6px;
          width: 80%;
          cursor: ns-resize;
          border-radius: 3px;
        }
      `;
      doc.head.appendChild(style);
    }

    // Make the element relative-positioned if static
    const pos = doc.defaultView?.getComputedStyle(el).position;
    if (pos === 'static') el.style.position = 'relative';

    const handleRight = doc.createElement('div');
    handleRight.className = 'orch-resize-handle orch-resize-handle-right';
    handleRight.dataset.axis = 'x';
    el.appendChild(handleRight);

    const handleBottom = doc.createElement('div');
    handleBottom.className = 'orch-resize-handle orch-resize-handle-bottom';
    handleBottom.dataset.axis = 'y';
    el.appendChild(handleBottom);

    const onMouseDown = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const target = e.currentTarget as HTMLElement;
      const axis = target.dataset.axis as 'x' | 'y';
      const rect = el.getBoundingClientRect();
      target.classList.add('active');

      dragStateRef.current = {
        active: true,
        axis,
        startPos: axis === 'x' ? e.clientX : e.clientY,
        startSize: axis === 'x' ? rect.width : rect.height,
        element: el,
        token: axis === 'x' ? '--glass-panel-max-width' : '--glass-panel-min-height',
      };
    };

    handleRight.addEventListener('mousedown', onMouseDown);
    handleBottom.addEventListener('mousedown', onMouseDown);
  }, []);

  // Global mousemove/mouseup for drag resize (attached to iframe doc)
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let doc: Document | null = null;
    let retryTimer: ReturnType<typeof setTimeout>;

    const tryAttach = () => {
      try { doc = iframe.contentDocument; } catch { return; }
      if (!doc?.body) { retryTimer = setTimeout(tryAttach, 500); return; }

      const onMouseMove = (e: MouseEvent) => {
        const state = dragStateRef.current;
        if (!state?.active) return;
        e.preventDefault();

        const delta = state.axis === 'x'
          ? e.clientX - state.startPos
          : e.clientY - state.startPos;
        const newSize = Math.max(100, state.startSize + delta);

        if (state.axis === 'x') {
          state.element.style.maxWidth = `${newSize}px`;
        } else {
          state.element.style.minHeight = `${newSize}px`;
        }
      };

      const onMouseUp = () => {
        const state = dragStateRef.current;
        if (!state?.active) return;

        // Remove active class from handles
        doc?.querySelectorAll('.orch-resize-handle.active').forEach(h => h.classList.remove('active'));
        dragStateRef.current = null;
      };

      doc.addEventListener('mousemove', onMouseMove, true);
      doc.addEventListener('mouseup', onMouseUp, true);
    };

    // Attach after iframe loads
    const onLoad = () => tryAttach();
    iframe.addEventListener('load', onLoad);
    tryAttach();

    return () => {
      clearTimeout(retryTimer);
      iframe.removeEventListener('load', onLoad);
    };
  }, [bridgeStatus.connected]);

  // Update text content in the preview (live text editing via orchestrator)
  const updateTextInPreview = useCallback((cssTargets: string[], textContent: string) => {
    if (!iframeRef.current?.contentDocument) return;
    const doc = iframeRef.current.contentDocument;
    cssTargets.forEach(selector => {
      try {
        const elements = doc.querySelectorAll(selector);
        elements.forEach(el => {
          // Only update innerText on leaf-level text containers to avoid wiping child elements
          if (el.children.length === 0) {
            el.textContent = textContent;
          } else {
            // Find the first text node or span child and update it
            const textNode = Array.from(el.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
            if (textNode) {
              textNode.textContent = textContent;
            }
          }
        });
      } catch {
        // Invalid selector — skip
      }
    });
  }, []);

  // Highlight specific objects in the preview and show tooltip
  const highlightRetryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const highlightObjectsInPreview = useCallback((cssTargets: string[], meta?: ObjectHighlightMeta, _retryCount = 0) => {
    // Clear any pending retry
    if (highlightRetryRef.current) { clearTimeout(highlightRetryRef.current); highlightRetryRef.current = null; }

    if (!iframeRef.current?.contentDocument) return;
    
    const doc = iframeRef.current.contentDocument;
    
    // Ensure highlight styles exist in iframe
    ensureHighlightStyles(doc);

    // Remove existing object highlights, labels, and resize handles
    doc.querySelectorAll('.orchestrator-object-highlight').forEach(el => {
      el.classList.remove('orchestrator-object-highlight');
      el.removeAttribute('data-orch-label');
    });
    doc.querySelectorAll('.orch-resize-handle').forEach(h => h.remove());

    // Remove existing tooltip
    doc.getElementById('orchestrator-tooltip')?.remove();
    
    let firstMatch: Element | null = null;
    const label = meta?.objectName || '';

    // Add highlight to matching objects (remove all-highlight to avoid overlap)
    cssTargets.forEach(selector => {
      try {
        const elements = doc.querySelectorAll(selector);
        elements.forEach(el => {
          el.classList.remove('orchestrator-all-highlight');
          el.classList.add('orchestrator-object-highlight');
          if (label) el.setAttribute('data-orch-label', label);
        });
        if (!firstMatch && elements.length > 0) firstMatch = elements[0];
      } catch {
        console.warn(`[IframePreview] Invalid selector: ${selector}`);
      }
    });

    // Inject resize handles if this is a panel-type object (has spacing tokens)
    if (firstMatch && meta && meta.spacingCount > 0) {
      injectResizeHandles(firstMatch as HTMLElement, doc);
    }

    // Retry if no elements found (iframe DOM may not be ready after navigation)
    if (!firstMatch && cssTargets.length > 0 && _retryCount < 5) {
      highlightRetryRef.current = setTimeout(() => {
        highlightObjectsInPreview(cssTargets, meta, _retryCount + 1);
      }, 500);
      return;
    }

    // Scroll to first match
    if (firstMatch) {
      (firstMatch as Element).scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Inject tooltip if we have metadata and a matched element
    if (meta && firstMatch) {
      // Ensure tooltip styles exist in iframe
      if (!doc.getElementById('orchestrator-tooltip-styles')) {
        const style = doc.createElement('style');
        style.id = 'orchestrator-tooltip-styles';
        style.textContent = `
          #orchestrator-tooltip {
            position: absolute;
            z-index: 99999;
            pointer-events: none;
            font-family: system-ui, -apple-system, sans-serif;
            animation: orch-tooltip-in 0.25s ease-out;
          }
          @keyframes orch-tooltip-in {
            from { opacity: 0; transform: translateY(4px); }
            to { opacity: 1; transform: translateY(0); }
          }
          #orchestrator-tooltip .orch-tip-inner {
            background: rgba(17,17,27,0.95);
            border: 1px solid rgba(251,191,36,0.4);
            border-radius: 12px;
            padding: 10px 12px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.5);
            max-width: 280px;
            backdrop-filter: blur(12px);
          }
          #orchestrator-tooltip .orch-tip-breadcrumb {
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 9px;
            color: #9ca3af;
            margin-bottom: 4px;
          }
          #orchestrator-tooltip .orch-tip-breadcrumb .page { color: #60a5fa; font-weight: 600; }
          #orchestrator-tooltip .orch-tip-breadcrumb .section { color: #c084fc; font-weight: 600; }
          #orchestrator-tooltip .orch-tip-breadcrumb .object { color: #fbbf24; font-weight: 600; }
          #orchestrator-tooltip .orch-tip-title {
            font-size: 12px;
            font-weight: 700;
            color: #f3f4f6;
            margin-bottom: 2px;
          }
          #orchestrator-tooltip .orch-tip-desc {
            font-size: 10px;
            color: #9ca3af;
            margin-bottom: 6px;
            line-height: 1.4;
          }
          #orchestrator-tooltip .orch-tip-badges {
            display: flex;
            flex-wrap: wrap;
            gap: 3px;
            margin-bottom: 6px;
          }
          #orchestrator-tooltip .orch-badge {
            font-size: 8px;
            font-weight: 500;
            padding: 2px 6px;
            border-radius: 4px;
          }
          #orchestrator-tooltip .orch-badge-color { background: rgba(236,72,153,0.15); color: #f9a8d4; }
          #orchestrator-tooltip .orch-badge-typo { background: rgba(34,211,238,0.15); color: #67e8f9; }
          #orchestrator-tooltip .orch-badge-spacing { background: rgba(34,197,94,0.15); color: #86efac; }
          #orchestrator-tooltip .orch-badge-effect { background: rgba(139,92,246,0.15); color: #c4b5fd; }
          #orchestrator-tooltip .orch-badge-font { background: rgba(245,158,11,0.15); color: #fcd34d; }
          #orchestrator-tooltip .orch-badge-transform { background: rgba(249,115,22,0.15); color: #fdba74; }
          #orchestrator-tooltip .orch-badge-text { background: rgba(16,185,129,0.15); color: #6ee7b7; }
          #orchestrator-tooltip .orch-tip-text-preview {
            font-size: 10px;
            color: #d1d5db;
            padding: 4px 8px;
            background: rgba(16,185,129,0.05);
            border: 1px solid rgba(16,185,129,0.2);
            border-radius: 6px;
            margin-bottom: 6px;
          }
          #orchestrator-tooltip .orch-tip-font-role {
            font-size: 10px;
            padding: 4px 8px;
            background: rgba(245,158,11,0.05);
            border: 1px solid rgba(245,158,11,0.2);
            border-radius: 6px;
            margin-bottom: 6px;
          }
          #orchestrator-tooltip .orch-tip-font-label { font-size: 8px; color: #fbbf24; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
          #orchestrator-tooltip .orch-tip-font-value { font-size: 9px; color: #fde68a; background: rgba(245,158,11,0.1); padding: 1px 6px; border-radius: 3px; margin-top: 2px; display: inline-block; }
          #orchestrator-tooltip .orch-tip-footer {
            font-size: 9px;
            color: rgba(251,191,36,0.6);
            text-align: center;
            padding-top: 4px;
            border-top: 1px solid rgba(107,114,128,0.3);
          }
        `;
        doc.head.appendChild(style);
      }

      const tooltip = doc.createElement('div');
      tooltip.id = 'orchestrator-tooltip';

      // Build badges HTML
      const badges: string[] = [];
      if (meta.colorCount > 0) badges.push(`<span class="orch-badge orch-badge-color">${meta.colorCount} Colors</span>`);
      if (meta.typoCount > 0) badges.push(`<span class="orch-badge orch-badge-typo">${meta.typoCount} Typography</span>`);
      if (meta.spacingCount > 0) badges.push(`<span class="orch-badge orch-badge-spacing">${meta.spacingCount} Spacing</span>`);
      if (meta.effectCount > 0) badges.push(`<span class="orch-badge orch-badge-effect">${meta.effectCount} Effects</span>`);
      if (meta.hasFont) badges.push('<span class="orch-badge orch-badge-font">Font Family</span>');
      if (meta.hasTransform) badges.push('<span class="orch-badge orch-badge-transform">Text Transform</span>');
      if (meta.hasEditableText) badges.push('<span class="orch-badge orch-badge-text">Editable Text</span>');

      let extraHTML = '';
      if (meta.hasEditableText && meta.editableTextDefault) {
        const escaped = meta.editableTextDefault.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        extraHTML += `<div class="orch-tip-text-preview">"${escaped}"</div>`;
      }
      if (meta.hasFont && meta.fontRole) {
        extraHTML += `<div class="orch-tip-font-role"><span class="orch-tip-font-label">Font Role</span><br/><span class="orch-tip-font-value">${meta.fontRole}</span></div>`;
      }

      tooltip.innerHTML = `
        <div class="orch-tip-inner">
          <div class="orch-tip-breadcrumb">
            <span class="page">${meta.pageName}</span>
            <span>›</span>
            <span class="section">${meta.sectionName}</span>
            <span>›</span>
            <span class="object">${meta.objectName}</span>
          </div>
          <div class="orch-tip-title">${meta.objectName}</div>
          <div class="orch-tip-desc">${meta.objectDescription}</div>
          <div class="orch-tip-badges">${badges.join('')}</div>
          ${extraHTML}
          <div class="orch-tip-footer">${meta.totalTokens} editable properties</div>
        </div>
      `;

      // Position near the first matched element
      const rect = (firstMatch as Element).getBoundingClientRect();
      const scrollY = doc.documentElement.scrollTop || doc.body.scrollTop;
      const scrollX = doc.documentElement.scrollLeft || doc.body.scrollLeft;

      // Place above element if room, otherwise below
      const tooltipTop = rect.top + scrollY - 8;
      const tooltipLeft = Math.max(8, rect.left + scrollX);

      tooltip.style.left = `${tooltipLeft}px`;
      tooltip.style.top = `${tooltipTop}px`;
      tooltip.style.transform = 'translateY(-100%)';

      doc.body.appendChild(tooltip);

      // Auto-remove after 6 seconds
      setTimeout(() => {
        tooltip.style.transition = 'opacity 0.3s ease-out';
        tooltip.style.opacity = '0';
        setTimeout(() => tooltip.remove(), 300);
      }, 6000);
    }
  }, []);

  // Effect: apply show-all highlights when toggled on, route changes, or bridge connects
  const showAllObjectsRef = useRef(showAllObjects);
  showAllObjectsRef.current = showAllObjects;
  const currentRouteRef = useRef(currentRoute);
  currentRouteRef.current = currentRoute;

  useEffect(() => {
    if (!showAllObjects || !bridgeStatus.connected) return;
    // Delay slightly to let iframe content render after navigation
    const timer = setTimeout(() => {
      highlightAllObjectsForPage(currentRoute);
    }, 500);
    return () => clearTimeout(timer);
  }, [showAllObjects, currentRoute, bridgeStatus.connected, highlightAllObjectsForPage]);

  // Re-apply all-object highlights after iframe finishes loading (navigation)
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const onLoad = () => {
      if (showAllObjectsRef.current) {
        // Wait for DOM to settle after load
        setTimeout(() => {
          highlightAllObjectsForPage(currentRouteRef.current);
        }, 800);
      }
    };
    iframe.addEventListener('load', onLoad);
    return () => iframe.removeEventListener('load', onLoad);
  }, [highlightAllObjectsForPage]);

  // Effect: clear all-object highlights when toggled off
  useEffect(() => {
    if (!showAllObjects) {
      clearAllObjectHighlights();
    }
  }, [showAllObjects, clearAllObjectHighlights]);

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Validate origin
      if (event.origin !== window.location.origin) return;

      const message = event.data as ThemeBridgeMessage;
      if (!message?.type || message.source !== 'theme-preview') return;

      switch (message.type) {
        case 'APP_READY':
          console.log('[IframePreview] Preview app ready');
          setBridgeStatus((prev) => ({ ...prev, connected: true }));
          break;

        case 'UPDATE_ACKNOWLEDGED':
          console.log('[IframePreview] Update acknowledged:', message.timestamp);
          setBridgeStatus((prev) => ({
            ...prev,
            lastAck: message.timestamp,
            ackCount: prev.ackCount + 1,
          }));
          if (testResult === 'testing') {
            setTestResult('success');
          }
          break;

        case 'CURRENT_STATE_RESPONSE':
          console.log('[IframePreview] Received current state from preview');
          break;


      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [testResult]);

  // Send theme updates to iframe when preview theme changes
  useEffect(() => {
    if (!iframeRef.current?.contentWindow) return;

    const message: ThemeBridgeMessage = {
      type: 'THEME_UPDATE',
      payload: previewTheme,
      timestamp: Date.now(),
      source: 'theme-editor',
    };

    try {
      iframeRef.current.contentWindow.postMessage(message, window.location.origin);
      setBridgeStatus((prev) => ({
        ...prev,
        lastUpdate: message.timestamp,
        updateCount: prev.updateCount + 1,
      }));
    } catch (err) {
      console.error('[IframePreview] Failed to send theme update:', err);
    }
  }, [previewTheme]);

  // Test bridge with unique color
  const runBridgeTest = useCallback(() => {
    if (!iframeRef.current?.contentWindow) {
      setTestResult('failed');
      return;
    }

    setTestResult('testing');

    // Create test theme with unique purple color (hsl(280, 50%, 50%))
    const testMessage: ThemeBridgeMessage = {
      type: 'THEME_UPDATE',
      payload: {
        ...previewTheme,
        name: 'Bridge Test Theme',
        colors: {
          ...previewTheme.colors,
          primary: { h: 280, s: 50, l: 50 }, // Test color: hsl(280, 50%, 50%)
        },
      },
      timestamp: Date.now(),
      source: 'theme-editor',
    };

    console.log('[IframePreview] Sending test THEME_UPDATE with hsl(280, 50%, 50%)');

    try {
      iframeRef.current.contentWindow.postMessage(testMessage, window.location.origin);
      setBridgeStatus((prev) => ({
        ...prev,
        lastUpdate: testMessage.timestamp,
        updateCount: prev.updateCount + 1,
      }));

      // Timeout for test result
      setTimeout(() => {
        setTestResult((current) => (current === 'testing' ? 'failed' : current));
      }, 3000);
    } catch (err) {
      console.error('[IframePreview] Test failed:', err);
      setTestResult('failed');
    }
  }, [previewTheme]);

  // Reload iframe
  const reloadPreview = useCallback(() => {
    if (iframeRef.current) {
      setBridgeStatus({
        connected: false,
        lastUpdate: null,
        lastAck: null,
        updateCount: 0,
        ackCount: 0,
      });
      iframeRef.current.contentWindow?.location.reload();
    }
  }, []);

  const viewportWidth = VIEWPORT_WIDTHS[viewport];

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-xl border border-gray-700/50 bg-gray-900">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-3 py-2 bg-gray-900/80 border-b border-gray-800 shrink-0">
        {/* Connection Status */}
        <div className="flex items-center gap-1.5">
          {bridgeStatus.connected ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className={`text-[10px] font-medium ${bridgeStatus.connected ? 'text-emerald-400' : 'text-red-400'}`}>
            {bridgeStatus.connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-2 text-[9px] text-gray-500">
          <span>Updates: {bridgeStatus.updateCount}</span>
          <span>Acks: {bridgeStatus.ackCount}</span>
        </div>

        <div className="w-px h-4 bg-gray-700" />

        {/* Page Navigation Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNavDropdown(!showNavDropdown)}
            className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-300 rounded-md hover:bg-gray-700 transition-colors"
          >
            <Navigation className="w-3 h-3 text-blue-400" />
            <span className="max-w-[100px] truncate">
              {NAVIGATION_ITEMS.find(item => item.route === currentRoute)?.name || 'Home'}
            </span>
            <ChevronDown className={`w-3 h-3 transition-transform ${showNavDropdown ? 'rotate-180' : ''}`} />
          </button>
          
          {showNavDropdown && (
            <div className="absolute top-full left-0 mt-1 w-40 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-50 py-1">
              {NAVIGATION_ITEMS.map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    navigateToRoute(item.route);
                    setShowNavDropdown(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-[10px] text-left transition-colors ${
                    currentRoute === item.route
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                  }`}
                >
                  <Target className="w-3 h-3" />
                  {item.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Element Pick Mode */}
        <button
          onClick={() => setPickMode(p => !p)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md transition-all ${
            pickMode
              ? 'bg-amber-500/30 text-amber-300 ring-1 ring-amber-500/50'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
          }`}
          title={pickMode ? 'Exit pick mode' : 'Hover over elements to inspect, click to edit'}
        >
          <Crosshair className="w-3 h-3" />
          {pickMode ? 'Picking...' : 'Pick'}
        </button>

        {/* Show All Objects Toggle */}
        <button
          onClick={() => setShowAllObjects(p => !p)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md transition-all ${
            showAllObjects
              ? 'bg-purple-500/30 text-purple-300 ring-1 ring-purple-500/50'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
          }`}
          title={showAllObjects ? 'Hide all object markers' : 'Show all customizable objects on current page'}
        >
          <Layers className="w-3 h-3" />
          {showAllObjects ? 'All Objects' : 'Show All'}
        </button>

        {/* Blueprint Toggle */}
        <button
          className={`p-1.5 rounded transition-colors ${
            showBlueprint ? 'bg-blue-500/20 text-blue-400' : 'text-gray-500 hover:text-gray-300'
          }`}
          title={showBlueprint ? 'Blueprint mode active' : 'Blueprint mode inactive'}
        >
          <Eye className="w-3.5 h-3.5" />
        </button>

        <div className="flex-1" />

        {/* Apply to Site / Discard */}
        {isDraftDirty && (
          <button
            onClick={() => {
              exitEditMode(true);
              setTimeout(() => enterEditMode(), 0);
            }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors"
            title="Discard all unsaved changes"
          >
            <Undo2 className="w-3 h-3" /> Discard
          </button>
        )}
        <button
          onClick={async () => {
            setApplying(true);
            try {
              await commitDraftToSite();
              setApplied(true);
              setTimeout(() => setApplied(false), 3000);
            } finally {
              setApplying(false);
            }
          }}
          disabled={applying || !isDraftDirty}
          className={`flex items-center gap-1 px-3 py-1 text-[10px] font-bold rounded-md transition-all ${
            applied
              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
              : isDraftDirty
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-600/30 hover:shadow-blue-500/40'
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          } disabled:opacity-60`}
          title={isDraftDirty ? 'Apply changes to the live site' : 'No changes to apply'}
        >
          {applying ? (
            <><Rocket className="w-3 h-3 animate-pulse" /> Applying...</>
          ) : applied ? (
            <><Check className="w-3 h-3" /> Applied!</>
          ) : (
            <><Rocket className="w-3 h-3" /> Apply to Site</>
          )}
        </button>
        {isDraftDirty && (
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="Unsaved changes" />
        )}

        <div className="w-px h-4 bg-gray-700" />

        {/* Test Button */}
        <button
          onClick={runBridgeTest}
          disabled={testResult === 'testing'}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md transition-colors ${
            testResult === 'testing'
              ? 'bg-amber-500/20 text-amber-400'
              : testResult === 'success'
              ? 'bg-emerald-500/20 text-emerald-400'
              : testResult === 'failed'
              ? 'bg-red-500/20 text-red-400'
              : 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30'
          }`}
          title="Test bridge with hsl(280, 50%, 50%)"
        >
          {testResult === 'testing' ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : testResult === 'success' ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : testResult === 'failed' ? (
            <XCircle className="w-3 h-3" />
          ) : (
            <TestTube2 className="w-3 h-3" />
          )}
          {testResult === 'testing' ? 'Testing...' : testResult === 'success' ? 'Pass' : testResult === 'failed' ? 'Failed' : 'Test Bridge'}
        </button>

        {/* Viewport Selector */}
        <div className="flex gap-0.5 bg-gray-800 rounded-md p-0.5">
          <button
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded ${viewport === 'desktop' ? 'bg-gray-700 text-gray-200' : 'text-gray-500 hover:text-gray-300'}`}
            title="Desktop"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewport('tablet')}
            className={`p-1.5 rounded ${viewport === 'tablet' ? 'bg-gray-700 text-gray-200' : 'text-gray-500 hover:text-gray-300'}`}
            title="Tablet"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded ${viewport === 'mobile' ? 'bg-gray-700 text-gray-200' : 'text-gray-500 hover:text-gray-300'}`}
            title="Mobile"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Reload */}
        <button
          onClick={reloadPreview}
          className="p-1.5 text-gray-500 hover:text-gray-300 rounded hover:bg-gray-800"
          title="Reload preview"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Iframe Container */}
      <div className="flex-1 flex items-start justify-center overflow-hidden bg-gray-950/50 p-2">
        <div
          className="h-full flex flex-col transition-all duration-300 ease-out bg-white"
          style={{
            width: viewportWidth ? `${viewportWidth}px` : '100%',
            maxWidth: '100%',
            borderRadius: viewport === 'mobile' ? '20px' : viewport === 'tablet' ? '12px' : '0',
            overflow: 'hidden',
            border: viewportWidth ? '1px solid rgba(107, 114, 128, 0.3)' : 'none',
          }}
        >
          {/* Viewport label */}
          {viewportWidth && (
            <div className="text-center py-1 bg-gray-900 text-[9px] text-gray-500 font-mono shrink-0">
              {viewportWidth}px — {viewport}
            </div>
          )}

          {/* Iframe */}
          <iframe
            ref={iframeRef}
            src="/"
            className="flex-1 w-full border-0"
            title="Theme Preview"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
      </div>

      {/* Debug Info */}
      <div className="px-3 py-1.5 bg-gray-900/80 border-t border-gray-800 shrink-0">
        <div className="flex items-center justify-between text-[9px] text-gray-500 font-mono">
          <span>
            Bridge: postMessage + BroadcastChannel | Origin: {window.location.origin}
          </span>
          {bridgeStatus.lastAck && (
            <span className="text-emerald-500">
              Last ACK: {new Date(bridgeStatus.lastAck).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
