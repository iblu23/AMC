'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { usePerformanceContext } from './PerformanceContext';
import {
    PerformanceOrchestrator,
    type OrchestratorOutput,
    type ModeTransitionEvent,
} from './PerformanceOrchestrator';
import { getRecommendedInitialMode } from './sessionModel';
import { MemoryIntelligence } from './memoryIntelligence';
import {
    BusinessMetricsTracker,
    detectSystemicFpsDropOff,
    type CorrelationInsight,
} from './businessMetrics';
import { DelightLayer, type DelightState } from './delightLayer';
import {
    detectEngine,
    resolveRenderStrategy,
    type BrowserRenderStrategy,
} from './browserCompatibility';
import { TelemetryCollector, type DeviceSegment } from './telemetry';
import { getPremiumModeHint, updatePremiumCookie } from './premiumMode';
import { ThermalGovernor, type ThermalState } from './thermalGovernor';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export interface OrchestratorV2Output extends OrchestratorOutput {
    /** Delight layer state — controls luxury micro-interactions */
    delight: DelightState;
    /** Browser-optimal rendering strategy */
    renderStrategy: BrowserRenderStrategy;
    /** Business-performance correlation insight */
    businessInsight: CorrelationInsight;
}

// ---------------------------------------------------------------------------
//  Defaults
// ---------------------------------------------------------------------------

const DEFAULT_OUTPUT: OrchestratorOutput = {
    qualityMode: 'balanced',
    animationBudget: {
        maxConcurrent: 14,
        springScale: 0.85,
        durationScale: 0.9,
        parallax: true,
        enable3D: true,
        glassmorphism: true,
    },
    loadingStrategy: 'lazy',
    renderingMode: 'full',
};

const DEFAULT_DELIGHT: DelightState = {
    tier: 'none',
    config: {
        microInteractions: false,
        idlePolish: false,
        progressiveEnhancement: false,
        motionFeedback: false,
        timeBasedPolish: false,
        effectOpacity: 0,
        durationScale: 0,
    },
    idleReady: false,
    sessionSeconds: 0,
};

const DEFAULT_INSIGHT: CorrelationInsight = {
    fpsDropOffDetected: false,
    inpEngagementIssue: false,
    loadDepthIssue: false,
    recommendation: 'none',
};

function applyThermalDownshift(
    output: OrchestratorOutput,
    thermal: ThermalState
): OrchestratorOutput {
    if (!thermal.downshiftMicroMotions) {
        return output;
    }

    return {
        ...output,
        animationBudget: {
            ...output.animationBudget,
            maxConcurrent: Math.max(2, Math.floor(output.animationBudget.maxConcurrent * 0.8)),
            durationScale: Math.max(0.45, output.animationBudget.durationScale * 0.85),
            parallax: false,
        },
    };
}

/**
 * Hook that provides the current orchestrator output (V2).
 *
 * Combines the static PerformanceSnapshot with live runtime signals
 * (FPS, memory pressure, user behavior) to produce adaptive quality decisions.
 *
 * V2 additions:
 *   - BusinessMetricsTracker — correlates FPS/INP with engagement (§15)
 *   - DelightLayer — luxury micro-interactions when headroom allows (§16)
 *   - BrowserRenderStrategy — parallel rendering per engine (§17)
 *   - TelemetryCollector — quality transitions, dropped frames, session scoring (§18)
 *   - All wired through PerformanceOrchestrator as the central brain (§19)
 */
export function usePerformanceOrchestrator(): OrchestratorV2Output {
    const snapshot = usePerformanceContext();
    const orchestratorRef = useRef<PerformanceOrchestrator | null>(null);
    const memoryRef = useRef<MemoryIntelligence | null>(null);
    const businessRef = useRef<BusinessMetricsTracker | null>(null);
    const delightRef = useRef<DelightLayer | null>(null);
    const telemetryRef = useRef<TelemetryCollector | null>(null);
    const thermalRef = useRef<ThermalGovernor | null>(null);

    const [output, setOutput] = useState<OrchestratorOutput>(DEFAULT_OUTPUT);
    const [delight, setDelight] = useState<DelightState>(DEFAULT_DELIGHT);
    const [businessInsight, setBusinessInsight] = useState<CorrelationInsight>(DEFAULT_INSIGHT);
    const [thermalState, setThermalState] = useState<ThermalState>({
        downshiftMicroMotions: false,
        avgFps: 60,
        interactionsInWindow: 0,
    });

    // Resolve browser render strategy once from snapshot (stable reference)
    const renderStrategy = useMemo(
        () => resolveRenderStrategy(snapshot.browser, snapshot.css),
        [snapshot.browser, snapshot.css]
    );

    useEffect(() => {
        // ---- Orchestrator (brain) ----
        const orchestrator = new PerformanceOrchestrator();
        orchestratorRef.current = orchestrator;

        const sessionHint = getRecommendedInitialMode();
        const premiumHint = getPremiumModeHint(snapshot);
        const initialHint = premiumHint ?? sessionHint;

        if (initialHint) {
            orchestrator.setInitialMode(initialHint);
        }

        // If systemic FPS drop-off detected across past sessions, start conservative
        if (detectSystemicFpsDropOff() && !initialHint) {
            orchestrator.setInitialMode('balanced');
        }

        // ---- Thermal Governor (Wave 2) ----
        const thermal = new ThermalGovernor();
        thermalRef.current = thermal;
        const unsubscribeThermal = thermal.subscribe(setThermalState);
        thermal.start();

        // ---- Memory Intelligence ----
        const memoryIntel = new MemoryIntelligence();
        memoryRef.current = memoryIntel;
        memoryIntel.start();

        // ---- Business Metrics (§15) ----
        const business = new BusinessMetricsTracker();
        businessRef.current = business;
        business.start();
        business.onInsight(setBusinessInsight);

        // ---- Delight Layer (§16) ----
        const delightLayer = new DelightLayer();
        delightRef.current = delightLayer;
        delightLayer.start();
        delightLayer.onStateChange(setDelight);

        // ---- Telemetry (§18) ----
        const segment: DeviceSegment = {
            browser: detectEngine(snapshot.browser),
            browserName: snapshot.browser.isChrome
                ? 'Chrome'
                : snapshot.browser.isSafari
                  ? 'Safari'
                  : snapshot.browser.isFirefox
                    ? 'Firefox'
                    : snapshot.browser.isEdge
                      ? 'Edge'
                      : snapshot.browser.isBrave
                        ? 'Brave'
                        : snapshot.browser.isOpera
                          ? 'Opera'
                          : 'Unknown',
            deviceTier: snapshot.hardwareTier,
            networkType: snapshot.network.effectiveType,
        };
        const telemetry = new TelemetryCollector(segment);
        telemetryRef.current = telemetry;
        telemetry.start();

        // ---- Wire orchestrator events ----
        const unsubscribe = orchestrator.subscribe((out) => {
            setOutput(out);

            // Feed FPS to business metrics & telemetry
            const fps = orchestrator.getFps();
            business.recordFps(fps);
            telemetry.recordFps(fps);

            // Update delight layer with current state
            const delightState = delightLayer.update(
                out.qualityMode,
                out.animationBudget,
                fps,
                snapshot.reducedMotion
            );
            setDelight(delightState);
        });

        // Feed transitions to telemetry
        const unsubTransition = orchestrator.onTransition((event: ModeTransitionEvent) => {
            telemetry.recordTransition(event);
            updatePremiumCookie(event.to);
        });

        orchestrator.start();

        // Initial evaluation
        const initial = orchestrator.evaluate(snapshot);
        setOutput(initial);
        updatePremiumCookie(initial.qualityMode);

        return () => {
            unsubscribe();
            unsubTransition();
            orchestrator.dispose();
            orchestratorRef.current = null;
            memoryIntel.dispose();
            memoryRef.current = null;
            business.dispose();
            businessRef.current = null;
            delightLayer.dispose();
            delightRef.current = null;
            telemetry.dispose();
            telemetryRef.current = null;
            unsubscribeThermal();
            thermal.stop();
            thermalRef.current = null;
        };
    }, [snapshot]);

    const adjustedOutput = useMemo(
        () => applyThermalDownshift(output, thermalState),
        [output, thermalState]
    );

    return useMemo(
        () => ({ ...adjustedOutput, delight, renderStrategy, businessInsight }),
        [adjustedOutput, delight, renderStrategy, businessInsight]
    );
}
