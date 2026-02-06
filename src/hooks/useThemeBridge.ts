/**
 * Theme Bridge - PostMessage communication layer for theme editor
 * 
 * Handles bidirectional communication between:
 * - Backend Editor (parent window)
 * - Frontend Preview (iframe or BroadcastChannel peer)
 * 
 * Message Protocol:
 * - THEME_UPDATE: Editor → Preview (theme config payload)
 * - APP_READY: Preview → Editor (preview mounted and ready)
 * - UPDATE_ACKNOWLEDGED: Preview → Editor (theme applied successfully)
 * - REQUEST_CURRENT_STATE: Editor → Preview (pull current theme from preview)
 * - CURRENT_STATE_RESPONSE: Preview → Editor (current theme payload)
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import type { ThemeConfig } from '@/types/theme';

// Message types for the bridge protocol
export type ThemeBridgeMessageType =
  | 'THEME_UPDATE'
  | 'APP_READY'
  | 'UPDATE_ACKNOWLEDGED'
  | 'REQUEST_CURRENT_STATE'
  | 'CURRENT_STATE_RESPONSE'
  | 'PING'
  | 'PONG'
  | 'ELEMENT_CLICKED';

export interface ThemeBridgeMessage {
  type: ThemeBridgeMessageType;
  payload?: ThemeConfig | { timestamp: number };
  timestamp: number;
  source: 'theme-editor' | 'theme-preview';
}

// Allowed origins for security validation
const ALLOWED_ORIGINS = [
  window.location.origin,
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

// BroadcastChannel name for same-origin communication
const BROADCAST_CHANNEL_NAME = 'amc-theme-bridge';

interface UseThemeBridgeOptions {
  role: 'editor' | 'preview';
  onThemeUpdate?: (theme: ThemeConfig) => void;
  onPreviewReady?: () => void;
  onUpdateAcknowledged?: (timestamp: number) => void;
  onStateRequest?: () => ThemeConfig | null;
  enabled?: boolean;
}

interface ThemeBridgeState {
  isPreviewReady: boolean;
  lastUpdateTimestamp: number | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected';
}

export function useThemeBridge({
  role,
  onThemeUpdate,
  onPreviewReady,
  onUpdateAcknowledged,
  onStateRequest,
  enabled = true,
}: UseThemeBridgeOptions) {
  const [state, setState] = useState<ThemeBridgeState>({
    isPreviewReady: false,
    lastUpdateTimestamp: null,
    connectionStatus: 'disconnected',
  });

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const pendingUpdatesRef = useRef<ThemeBridgeMessage[]>([]);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Validate message origin for security
  const isValidOrigin = useCallback((origin: string): boolean => {
    return ALLOWED_ORIGINS.includes(origin) || origin === window.location.origin;
  }, []);

  // Create and send a bridge message
  const createMessage = useCallback(
    (type: ThemeBridgeMessageType, payload?: ThemeConfig | { timestamp: number }): ThemeBridgeMessage => ({
      type,
      payload,
      timestamp: Date.now(),
      source: role === 'editor' ? 'theme-editor' : 'theme-preview',
    }),
    [role]
  );

  // Send message via postMessage (to iframe or parent)
  const sendPostMessage = useCallback(
    (message: ThemeBridgeMessage, targetWindow?: Window | null) => {
      const target = targetWindow || (role === 'preview' ? window.parent : iframeRef.current?.contentWindow);
      if (target && target !== window) {
        try {
          target.postMessage(message, window.location.origin);
        } catch (err) {
          console.warn('[ThemeBridge] postMessage failed:', err);
        }
      }
    },
    [role]
  );

  // Send message via BroadcastChannel (same-origin alternative)
  const sendBroadcast = useCallback((message: ThemeBridgeMessage) => {
    if (broadcastChannelRef.current) {
      try {
        broadcastChannelRef.current.postMessage(message);
      } catch (err) {
        console.warn('[ThemeBridge] BroadcastChannel send failed:', err);
      }
    }
  }, []);

  // Send message through all available channels
  const sendMessage = useCallback(
    (type: ThemeBridgeMessageType, payload?: ThemeConfig | { timestamp: number }) => {
      const message = createMessage(type, payload);
      sendPostMessage(message);
      sendBroadcast(message);
      return message;
    },
    [createMessage, sendPostMessage, sendBroadcast]
  );

  // Debounced theme update sender (for editor role)
  const sendThemeUpdate = useCallback(
    (theme: ThemeConfig, immediate = false) => {
      if (role !== 'editor') return;

      const send = () => {
        const message = sendMessage('THEME_UPDATE', theme);
        setState((prev) => ({ ...prev, lastUpdateTimestamp: message.timestamp }));
        console.log('[ThemeBridge] Sent THEME_UPDATE:', { timestamp: message.timestamp });
      };

      if (immediate) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        send();
      } else {
        // Debounce rapid updates (e.g., color slider changes)
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(send, 16); // ~60fps
      }
    },
    [role, sendMessage]
  );

  // Request current state from preview (for editor role)
  const requestCurrentState = useCallback(() => {
    if (role !== 'editor') return;
    sendMessage('REQUEST_CURRENT_STATE');
    console.log('[ThemeBridge] Requested current state from preview');
  }, [role, sendMessage]);

  // Handle incoming messages
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      // Validate origin
      if (!isValidOrigin(event.origin)) {
        console.warn('[ThemeBridge] Rejected message from unauthorized origin:', event.origin);
        return;
      }

      const message = event.data as ThemeBridgeMessage;

      // Validate message structure
      if (!message?.type || !message?.source || !message?.timestamp) {
        return; // Not a theme bridge message
      }

      // Ignore messages from same role (prevent echo)
      if (
        (role === 'editor' && message.source === 'theme-editor') ||
        (role === 'preview' && message.source === 'theme-preview')
      ) {
        return;
      }

      console.log(`[ThemeBridge:${role}] Received:`, message.type, { timestamp: message.timestamp });

      switch (message.type) {
        case 'THEME_UPDATE':
          if (role === 'preview' && message.payload && onThemeUpdate) {
            onThemeUpdate(message.payload as ThemeConfig);
            // Send acknowledgment
            sendMessage('UPDATE_ACKNOWLEDGED', { timestamp: message.timestamp });
          }
          break;

        case 'APP_READY':
          if (role === 'editor') {
            setState((prev) => ({ ...prev, isPreviewReady: true, connectionStatus: 'connected' }));
            onPreviewReady?.();
            // Flush any pending updates
            if (pendingUpdatesRef.current.length > 0) {
              const latest = pendingUpdatesRef.current[pendingUpdatesRef.current.length - 1];
              if (latest.payload) {
                sendThemeUpdate(latest.payload as ThemeConfig, true);
              }
              pendingUpdatesRef.current = [];
            }
          }
          break;

        case 'UPDATE_ACKNOWLEDGED':
          if (role === 'editor' && onUpdateAcknowledged) {
            const ackPayload = message.payload as { timestamp: number } | undefined;
            onUpdateAcknowledged(ackPayload?.timestamp || message.timestamp);
          }
          break;

        case 'REQUEST_CURRENT_STATE':
          if (role === 'preview' && onStateRequest) {
            const currentTheme = onStateRequest();
            if (currentTheme) {
              sendMessage('CURRENT_STATE_RESPONSE', currentTheme);
            }
          }
          break;

        case 'CURRENT_STATE_RESPONSE':
          if (role === 'editor' && message.payload && onThemeUpdate) {
            onThemeUpdate(message.payload as ThemeConfig);
          }
          break;

        case 'PING':
          sendMessage('PONG');
          break;

        case 'PONG':
          setState((prev) => ({ ...prev, connectionStatus: 'connected' }));
          break;
      }
    },
    [role, isValidOrigin, onThemeUpdate, onPreviewReady, onUpdateAcknowledged, onStateRequest, sendMessage, sendThemeUpdate]
  );

  // Set up message listeners and BroadcastChannel
  useEffect(() => {
    if (!enabled) return;

    // Set up postMessage listener
    window.addEventListener('message', handleMessage);

    // Set up BroadcastChannel for same-origin communication
    try {
      broadcastChannelRef.current = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      broadcastChannelRef.current.onmessage = (event) => {
        handleMessage({ ...event, origin: window.location.origin } as MessageEvent);
      };
    } catch (err) {
      console.log('[ThemeBridge] BroadcastChannel not available, using postMessage only');
    }

    // If preview role, send APP_READY on mount
    if (role === 'preview') {
      // Delay slightly to ensure parent is ready
      const readyTimer = setTimeout(() => {
        sendMessage('APP_READY');
        console.log('[ThemeBridge] Preview sent APP_READY');
      }, 100);

      return () => {
        clearTimeout(readyTimer);
        window.removeEventListener('message', handleMessage);
        broadcastChannelRef.current?.close();
      };
    }

    // If editor role, set connecting status
    if (role === 'editor') {
      setState((prev) => ({ ...prev, connectionStatus: 'connecting' }));
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      broadcastChannelRef.current?.close();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [enabled, role, handleMessage, sendMessage]);

  // Register iframe ref for editor role
  const registerIframe = useCallback((iframe: HTMLIFrameElement | null) => {
    iframeRef.current = iframe;
    if (iframe && role === 'editor') {
      // Send ping to check if preview is ready
      const pingTimer = setInterval(() => {
        if (state.isPreviewReady) {
          clearInterval(pingTimer);
          return;
        }
        sendMessage('PING');
      }, 500);

      return () => clearInterval(pingTimer);
    }
    return undefined;
  }, [role, state.isPreviewReady, sendMessage]);

  return {
    ...state,
    sendThemeUpdate,
    requestCurrentState,
    registerIframe,
    sendMessage,
  };
}

// Test utility: Send a test THEME_UPDATE with unique color
export function sendTestThemeUpdate(iframeWindow: Window | null, testColor = 'hsl(280, 50%, 50%)') {
  if (!iframeWindow) {
    console.error('[ThemeBridge] No iframe window provided for test');
    return;
  }

  // Parse HSL string to object
  const match = testColor.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) {
    console.error('[ThemeBridge] Invalid HSL format:', testColor);
    return;
  }

  const testHSL = { h: parseInt(match[1]), s: parseInt(match[2]), l: parseInt(match[3]) };

  const testMessage: ThemeBridgeMessage = {
    type: 'THEME_UPDATE',
    payload: {
      name: 'Test Theme',
      version: '1.0.0',
      colors: {
        primary: testHSL,
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 220, s: 20, l: 50 },
        secondaryForeground: { h: 0, s: 0, l: 100 },
        accent: { h: 180, s: 40, l: 50 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 30, s: 60, l: 60 },
        warmForeground: { h: 30, s: 20, l: 20 },
        muted: { h: 220, s: 10, l: 90 },
        mutedForeground: { h: 220, s: 10, l: 40 },
        background: { h: 0, s: 0, l: 100 },
        foreground: { h: 220, s: 10, l: 10 },
        border: { h: 220, s: 10, l: 85 },
        card: { h: 0, s: 0, l: 100 },
        cardForeground: { h: 220, s: 10, l: 10 },
      },
    } as ThemeConfig,
    timestamp: Date.now(),
    source: 'theme-editor',
  };

  try {
    iframeWindow.postMessage(testMessage, window.location.origin);
    console.log('[ThemeBridge] Test THEME_UPDATE sent:', { testColor, timestamp: testMessage.timestamp });
  } catch (err) {
    console.error('[ThemeBridge] Test send failed:', err);
  }
}
