/** Medical Travel Orchestration — Services Layer */

import type {
    WizardState,
    WizardPhase,
    CostBreakdown,
    MonetaryAmount,
    PackingItem,
    WeatherForecast,
    CarbonFootprint,
} from '../types';
import { validatePhase, type ValidationResult } from '../validation';

// ── Wizard State Management ──

export function createInitialWizardState(): WizardState {
    return {
        currentPhase: 'medical-assessment',
        completedPhases: [],
        medicalAssessment: {},
        destination: {},
        temporalPlan: {},
        mobilityPlan: {},
        recoveryTimeline: {},
        isSubmitting: false,
        errors: {},
    };
}

export function getPhaseIndex(phase: WizardPhase): number {
    const phases: WizardPhase[] = [
        'medical-assessment',
        'destination-selection',
        'temporal-planning',
        'mobility-mapping',
        'recovery-timeline',
    ];
    return phases.indexOf(phase);
}

export function getNextPhase(current: WizardPhase): WizardPhase | null {
    const phases: WizardPhase[] = [
        'medical-assessment',
        'destination-selection',
        'temporal-planning',
        'mobility-mapping',
        'recovery-timeline',
    ];
    const idx = phases.indexOf(current);
    return idx < phases.length - 1 ? phases[idx + 1] : null;
}

export function getPreviousPhase(current: WizardPhase): WizardPhase | null {
    const phases: WizardPhase[] = [
        'medical-assessment',
        'destination-selection',
        'temporal-planning',
        'mobility-mapping',
        'recovery-timeline',
    ];
    const idx = phases.indexOf(current);
    return idx > 0 ? phases[idx - 1] : null;
}

export function getPhaseData(state: WizardState, phase: WizardPhase): Record<string, unknown> {
    const phaseDataMap: Record<WizardPhase, Record<string, unknown>> = {
        'medical-assessment': state.medicalAssessment as Record<string, unknown>,
        'destination-selection': state.destination as Record<string, unknown>,
        'temporal-planning': state.temporalPlan as Record<string, unknown>,
        'mobility-mapping': state.mobilityPlan as Record<string, unknown>,
        'recovery-timeline': state.recoveryTimeline as Record<string, unknown>,
    };
    return phaseDataMap[phase];
}

export function validateCurrentPhase(state: WizardState): ValidationResult {
    const data = getPhaseData(state, state.currentPhase);
    return validatePhase(state.currentPhase, data);
}

export function canAdvancePhase(state: WizardState): boolean {
    const result = validateCurrentPhase(state);
    return result.valid;
}

export function getCompletionPercentage(state: WizardState): number {
    return Math.round((state.completedPhases.length / 5) * 100);
}

// ── Cost Calculation ──

export function calculateCostBreakdown(
    medicalCost: number,
    flightCost: number,
    hotelCost: number,
    transportCost: number,
    visaCost: number,
    insuranceCost: number,
    conciergeCost: number,
    offsetCost: number,
    currency: string,
    localCurrency: string,
    exchangeRate: number
): CostBreakdown {
    const subtotalAmount =
        medicalCost +
        flightCost +
        hotelCost +
        transportCost +
        visaCost +
        insuranceCost +
        conciergeCost +
        offsetCost;

    const taxesAmount = Math.round(subtotalAmount * 0.05 * 100) / 100;
    const totalAmount = subtotalAmount + taxesAmount;

    const amt = (amount: number, cur: string): MonetaryAmount => ({
        amount: Math.round(amount * 100) / 100,
        currency: cur,
    });

    return {
        medical: amt(medicalCost, currency),
        flights: amt(flightCost, currency),
        accommodation: amt(hotelCost, currency),
        groundTransport: amt(transportCost, currency),
        visaFees: amt(visaCost, currency),
        insurance: amt(insuranceCost, currency),
        conciergeServices: amt(conciergeCost, currency),
        carbonOffset: amt(offsetCost, currency),
        subtotal: amt(subtotalAmount, currency),
        taxesAndFees: amt(taxesAmount, currency),
        total: amt(totalAmount, currency),
        localCurrencyTotal: amt(Math.round(totalAmount * exchangeRate * 100) / 100, localCurrency),
    };
}

// ── Carbon Footprint Estimation ──

export function estimateCarbonFootprint(
    flightDistanceKm: number,
    hotelNights: number,
    groundTransportKm: number
): CarbonFootprint {
    const aviationKg = Math.round(flightDistanceKm * 0.115 * 100) / 100;
    const accommodationKg = Math.round(hotelNights * 21.2 * 100) / 100;
    const groundKg = Math.round(groundTransportKm * 0.171 * 100) / 100;
    const total = Math.round((aviationKg + accommodationKg + groundKg) * 100) / 100;

    return {
        aviation: {
            kgCO2e: aviationKg,
            methodology: 'ICAO Carbon Emissions Calculator',
            scope: 'scope-3',
        },
        groundTransport: {
            kgCO2e: groundKg,
            methodology: 'DEFRA GHG Conversion Factors 2025',
            scope: 'scope-3',
        },
        accommodation: {
            kgCO2e: accommodationKg,
            methodology: 'Cornell Hotel Sustainability Benchmarking',
            scope: 'scope-3',
        },
        totalKgCO2e: total,
        offsetCost: {
            amount: Math.round(total * 0.025 * 100) / 100,
            currency: 'EUR',
        },
        offsetProvider: 'Gold Standard VER',
    };
}

// ── Packing List Generation ──

export function generatePackingList(
    procedureCategory: string,
    climate: 'tropical' | 'temperate' | 'cold' | 'arid',
    recoveryDays: number,
    mobilityClass: string
): PackingItem[] {
    const items: PackingItem[] = [];

    // Essential documents
    items.push(
        {
            name: 'Passport',
            category: 'documents',
            necessity: 'essential',
            procedureSpecific: false,
            climateSpecific: false,
        },
        {
            name: 'Medical records & referral letters',
            category: 'documents',
            necessity: 'essential',
            procedureSpecific: true,
            climateSpecific: false,
        },
        {
            name: 'Insurance documentation',
            category: 'documents',
            necessity: 'essential',
            procedureSpecific: false,
            climateSpecific: false,
        },
        {
            name: 'Prescription list with dosages',
            category: 'documents',
            necessity: 'essential',
            procedureSpecific: true,
            climateSpecific: false,
        }
    );

    // Medical essentials
    items.push(
        {
            name: 'Current medications (2-week supply)',
            category: 'medical',
            necessity: 'essential',
            procedureSpecific: false,
            climateSpecific: false,
        },
        {
            name: 'Emergency medical kit',
            category: 'medical',
            necessity: 'essential',
            procedureSpecific: false,
            climateSpecific: false,
        }
    );

    // Procedure-specific items
    if (procedureCategory.includes('plastic') || procedureCategory.includes('cosmetic')) {
        items.push(
            {
                name: 'Compression garments',
                category: 'medical',
                necessity: 'essential',
                procedureSpecific: true,
                climateSpecific: false,
            },
            {
                name: 'Button-front loose clothing',
                category: 'clothing',
                necessity: 'essential',
                procedureSpecific: true,
                climateSpecific: false,
                notes: 'Avoid pullover garments post-surgery',
            },
            {
                name: 'Surgical drainage management kit',
                category: 'medical',
                necessity: 'recommended',
                procedureSpecific: true,
                climateSpecific: false,
            }
        );
    }

    // Climate-specific
    if (climate === 'tropical') {
        items.push(
            {
                name: 'Lightweight breathable fabrics',
                category: 'clothing',
                necessity: 'recommended',
                procedureSpecific: false,
                climateSpecific: true,
            },
            {
                name: 'SPF 50+ sunscreen (post-op safe)',
                category: 'medical',
                necessity: 'essential',
                procedureSpecific: true,
                climateSpecific: true,
            }
        );
    } else if (climate === 'cold') {
        items.push({
            name: 'Warm layered clothing (easy to remove)',
            category: 'clothing',
            necessity: 'recommended',
            procedureSpecific: true,
            climateSpecific: true,
            notes: 'Front-zip jackets preferred post-surgery',
        });
    }

    // Recovery comfort
    if (recoveryDays > 3) {
        items.push(
            {
                name: 'Travel pillow (memory foam)',
                category: 'comfort',
                necessity: 'recommended',
                procedureSpecific: false,
                climateSpecific: false,
            },
            {
                name: 'Tablet/e-reader for recovery',
                category: 'electronics',
                necessity: 'optional',
                procedureSpecific: false,
                climateSpecific: false,
            }
        );
    }

    // Mobility-specific
    if (mobilityClass !== 'fully-mobile') {
        items.push({
            name: 'Portable mobility aids',
            category: 'medical',
            necessity: 'recommended',
            procedureSpecific: false,
            climateSpecific: false,
        });
    }

    return items;
}

// ── Weather Risk Assessment ──

export function assessSurgicalWeatherRisk(forecast: WeatherForecast): {
    riskLevel: 'low' | 'moderate' | 'elevated';
    factors: string[];
} {
    const factors: string[] = [];
    let riskScore = 0;

    if (forecast.barometricPressure < 1005 || forecast.barometricPressure > 1025) {
        factors.push('Barometric pressure outside optimal range');
        riskScore += 1;
    }

    if (forecast.airQualityIndex > 100) {
        factors.push('Elevated air quality index may affect respiratory procedures');
        riskScore += forecast.airQualityIndex > 150 ? 2 : 1;
    }

    if (forecast.humidity > 80) {
        factors.push('High humidity may affect wound healing');
        riskScore += 1;
    }

    if (forecast.temperature.max > 35) {
        factors.push('Extreme heat may affect recovery comfort');
        riskScore += 1;
    }

    return {
        riskLevel: riskScore >= 3 ? 'elevated' : riskScore >= 1 ? 'moderate' : 'low',
        factors,
    };
}

// ── Format Helpers ──

export function formatCurrency(amount: MonetaryAmount): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: amount.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount.amount);
}

export * from './amadeus';
export * from './googleMaps';

export function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
}
