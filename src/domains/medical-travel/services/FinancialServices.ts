/** Medical Travel Cost Engine — Financial Services
 *
 * Hybrid Data Model:
 *  1. Direct Clinic Feed — AMC internal pricing database
 *  2. Market Benchmark API — PPP multipliers (Numbeo / World Bank)
 *  3. Calculation Layer — Total_Cost_Home = (Average_Procedure_Cost_Home × PPP_Multiplier) + Indirect_Costs
 *
 * Currency normalisation via ExchangeRate-API with cached fallback.
 */

import type { FinancialSnapshot, CostStack, CostLineItem } from '../types';

// ── Constants ──

const DEFAULT_CONTINGENCY_RATE = 0.175; // 17.5 % midpoint of 15-20 %
const EXCHANGE_RATE_TTL_MS = 3_600_000; // 1 hour

// ── Clinic Pricing Database (Direct Feed) ──

interface ClinicPackage {
    procedureType: string;
    surgery: number;
    travel: number;
    accommodation: number;
    concierge: number;
    postOpCare: number;
    currency: string;
}

const AMC_PACKAGES: Record<string, ClinicPackage> = {
    rhinoplasty: {
        procedureType: 'rhinoplasty',
        surgery: 4500,
        travel: 800,
        accommodation: 1800,
        concierge: 600,
        postOpCare: 400,
        currency: 'EUR',
    },
    facelift: {
        procedureType: 'facelift',
        surgery: 7200,
        travel: 800,
        accommodation: 2400,
        concierge: 800,
        postOpCare: 600,
        currency: 'EUR',
    },
    'breast-augmentation': {
        procedureType: 'breast-augmentation',
        surgery: 5000,
        travel: 800,
        accommodation: 1800,
        concierge: 600,
        postOpCare: 400,
        currency: 'EUR',
    },
    liposuction: {
        procedureType: 'liposuction',
        surgery: 3800,
        travel: 800,
        accommodation: 1500,
        concierge: 500,
        postOpCare: 350,
        currency: 'EUR',
    },
    'tummy-tuck': {
        procedureType: 'tummy-tuck',
        surgery: 5500,
        travel: 800,
        accommodation: 2200,
        concierge: 700,
        postOpCare: 500,
        currency: 'EUR',
    },
    blepharoplasty: {
        procedureType: 'blepharoplasty',
        surgery: 3200,
        travel: 800,
        accommodation: 1200,
        concierge: 500,
        postOpCare: 300,
        currency: 'EUR',
    },
    'dental-implants': {
        procedureType: 'dental-implants',
        surgery: 2800,
        travel: 800,
        accommodation: 1200,
        concierge: 400,
        postOpCare: 250,
        currency: 'EUR',
    },
    'hair-transplant': {
        procedureType: 'hair-transplant',
        surgery: 3500,
        travel: 800,
        accommodation: 1400,
        concierge: 500,
        postOpCare: 300,
        currency: 'EUR',
    },
};

const DEFAULT_PACKAGE: ClinicPackage = {
    procedureType: 'general',
    surgery: 5000,
    travel: 800,
    accommodation: 1800,
    concierge: 600,
    postOpCare: 400,
    currency: 'EUR',
};

// ── PPP Multipliers by Country (Market Benchmark) ──
// Derived from World Bank ICP / Numbeo indices. Updated periodically.

const PPP_MULTIPLIERS: Record<string, number> = {
    'United States': 1.0,
    'United Kingdom': 0.92,
    Germany: 0.85,
    France: 0.88,
    Netherlands: 0.87,
    Switzerland: 1.35,
    Norway: 1.28,
    Sweden: 1.05,
    Denmark: 1.12,
    Ireland: 0.95,
    Australia: 0.98,
    Canada: 0.9,
    Japan: 0.75,
    'South Korea': 0.65,
    Poland: 0.48,
    'Czech Republic': 0.52,
    Hungary: 0.45,
    Turkey: 0.3,
    Thailand: 0.28,
    Mexico: 0.35,
    Brazil: 0.38,
    India: 0.22,
    UAE: 0.88,
    'Saudi Arabia': 0.78,
    Israel: 0.9,
    Italy: 0.82,
    Spain: 0.78,
    Portugal: 0.68,
    Austria: 0.87,
    Belgium: 0.86,
    Finland: 1.02,
    Singapore: 0.95,
    Russia: 0.35,
    China: 0.4,
};

// Home-country average procedure costs (USD-normalised baseline)
const HOME_PROCEDURE_BASELINES_USD: Record<string, number> = {
    rhinoplasty: 12000,
    facelift: 18000,
    'breast-augmentation': 10500,
    liposuction: 8500,
    'tummy-tuck': 12500,
    blepharoplasty: 7500,
    'dental-implants': 6000,
    'hair-transplant': 10000,
};

const DEFAULT_HOME_BASELINE_USD = 10000;

// ── Cached Exchange Rates ──

interface CachedRate {
    rate: number;
    timestamp: number;
}

const rateCache = new Map<string, CachedRate>();

// ── Currency Country Mapping ──

const COUNTRY_CURRENCIES: Record<string, string> = {
    'United States': 'USD',
    'United Kingdom': 'GBP',
    Germany: 'EUR',
    France: 'EUR',
    Netherlands: 'EUR',
    Switzerland: 'CHF',
    Norway: 'NOK',
    Sweden: 'SEK',
    Denmark: 'DKK',
    Ireland: 'EUR',
    Australia: 'AUD',
    Canada: 'CAD',
    Japan: 'JPY',
    'South Korea': 'KRW',
    Poland: 'PLN',
    'Czech Republic': 'CZK',
    Hungary: 'HUF',
    Turkey: 'TRY',
    Thailand: 'THB',
    Mexico: 'MXN',
    Brazil: 'BRL',
    India: 'INR',
    UAE: 'AED',
    'Saudi Arabia': 'SAR',
    Israel: 'ILS',
    Italy: 'EUR',
    Spain: 'EUR',
    Portugal: 'EUR',
    Austria: 'EUR',
    Belgium: 'EUR',
    Finland: 'EUR',
    Singapore: 'SGD',
    Russia: 'RUB',
    China: 'CNY',
};

// ── Fallback / Cached Static Exchange Rates (EUR base) ──

const FALLBACK_RATES_EUR: Record<string, number> = {
    USD: 1.08,
    GBP: 0.86,
    CHF: 0.97,
    NOK: 11.5,
    SEK: 11.2,
    DKK: 7.46,
    AUD: 1.65,
    CAD: 1.47,
    JPY: 162.0,
    KRW: 1420.0,
    PLN: 4.32,
    CZK: 25.2,
    HUF: 395.0,
    TRY: 34.5,
    THB: 37.5,
    MXN: 18.5,
    BRL: 5.35,
    INR: 90.5,
    AED: 3.97,
    SAR: 4.05,
    ILS: 3.95,
    SGD: 1.45,
    RUB: 98.0,
    CNY: 7.85,
    EUR: 1.0,
};

// ── Public API ──

export function getCountryCurrency(country: string): string {
    return COUNTRY_CURRENCIES[country] ?? 'EUR';
}

export function getPPPMultiplier(country: string): number {
    return PPP_MULTIPLIERS[country] ?? 0.75;
}

export function getClinicPackage(procedureType: string): ClinicPackage {
    const normalised = procedureType.toLowerCase().replace(/\s+/g, '-');
    return AMC_PACKAGES[normalised] ?? DEFAULT_PACKAGE;
}

/**
 * Fetch live exchange rate from ExchangeRate-API.
 * Falls back to cached/static rates on failure.
 */
export async function fetchExchangeRate(
    from: string,
    to: string,
    signal?: AbortSignal
): Promise<{ rate: number; source: 'live' | 'cached' }> {
    if (from === to) return { rate: 1, source: 'live' };

    const cacheKey = `${from}-${to}`;
    const cached = rateCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < EXCHANGE_RATE_TTL_MS) {
        return { rate: cached.rate, source: 'cached' };
    }

    try {
        const res = await fetch(`https://open.er-api.com/v6/latest/${from}`, {
            signal,
            next: { revalidate: 3600 },
        });
        if (!res.ok) throw new Error(`Exchange rate API ${res.status}`);

        const data = (await res.json()) as { rates?: Record<string, number> };
        const rate = data.rates?.[to];
        if (typeof rate !== 'number') throw new Error(`No rate for ${to}`);

        rateCache.set(cacheKey, { rate, timestamp: Date.now() });
        return { rate, source: 'live' };
    } catch {
        // Fallback: derive from static EUR-based rates
        const fromEur = FALLBACK_RATES_EUR[from] ?? 1;
        const toEur = FALLBACK_RATES_EUR[to] ?? 1;
        const fallback = toEur / fromEur;
        return { rate: fallback, source: 'cached' };
    }
}

/**
 * Fetch PPP multiplier from external source.
 * Falls back to internal static table.
 */
export async function fetchPPPMultiplier(
    country: string,
    _signal?: AbortSignal
): Promise<{ multiplier: number; source: 'live' | 'cached' }> {
    // The Numbeo / World Bank APIs require API keys.
    // In production, this would call the real endpoint.
    // For now, return calibrated static values with simulated async.
    const multiplier = PPP_MULTIPLIERS[country];
    if (multiplier !== undefined) {
        return { multiplier, source: 'cached' };
    }
    return { multiplier: 0.75, source: 'cached' };
}

// ── Cost Stack Builders ──

function buildHomeStack(
    procedureType: string,
    baselineCostUSD: number,
    pppMultiplier: number,
    targetCurrency: string,
    eurToTargetRate: number,
    contingencyRate: number
): CostStack {
    const adjustedBase = baselineCostUSD * pppMultiplier;

    // Convert USD to target currency via EUR intermediary
    const usdToEur = 1 / (FALLBACK_RATES_EUR['USD'] ?? 1.08);
    const usdToTarget = usdToEur * eurToTargetRate;
    const toTarget = (usd: number) => Math.round(usd * usdToTarget);

    const surgeryHome = toTarget(adjustedBase);
    const hospitalStay = toTarget(adjustedBase * 0.25);
    const waitingTimeCost = toTarget(adjustedBase * 0.12);
    const hiddenFees = toTarget(adjustedBase * 0.15);
    const subtotal = surgeryHome + hospitalStay + waitingTimeCost + hiddenFees;
    const contingency = Math.round(subtotal * contingencyRate);

    const items: CostLineItem[] = [
        { label: 'Surgery / Procedure', amount: surgeryHome, category: 'procedure' },
        { label: 'Hospital Stay', amount: hospitalStay, category: 'procedure' },
        { label: 'Waiting-Time Opportunity Cost', amount: waitingTimeCost, category: 'hidden' },
        { label: 'Hidden Fees & Admin', amount: hiddenFees, category: 'hidden' },
        { label: 'Contingency Buffer', amount: contingency, category: 'contingency' },
    ];

    return {
        label: 'Home Country Total Cost',
        currency: targetCurrency,
        items,
        total: subtotal + contingency,
    };
}

function buildDestinationStack(
    pkg: ClinicPackage,
    eurToTargetRate: number,
    targetCurrency: string,
    contingencyRate: number
): CostStack {
    const toTarget = (eur: number) => Math.round(eur * eurToTargetRate);

    const surgery = toTarget(pkg.surgery);
    const travel = toTarget(pkg.travel);
    const accommodation = toTarget(pkg.accommodation);
    const concierge = toTarget(pkg.concierge);
    const postOpCare = toTarget(pkg.postOpCare);
    const subtotal = surgery + travel + accommodation + concierge + postOpCare;
    const contingency = Math.round(subtotal * contingencyRate);

    const items: CostLineItem[] = [
        { label: 'Surgery / Procedure', amount: surgery, category: 'procedure' },
        { label: 'Travel & Flights', amount: travel, category: 'travel' },
        { label: 'Luxury Accommodation', amount: accommodation, category: 'accommodation' },
        { label: 'VIP Concierge Services', amount: concierge, category: 'service' },
        { label: 'Post-Operative Care', amount: postOpCare, category: 'service' },
        { label: 'Contingency Buffer', amount: contingency, category: 'contingency' },
    ];

    return {
        label: 'AMC Experience',
        currency: targetCurrency,
        items,
        total: subtotal + contingency,
    };
}

// ── Main Calculation ──

export interface CalculateSnapshotParams {
    homeCountry: string;
    procedureType: string;
    contingencyRate?: number;
    signal?: AbortSignal;
}

export async function calculateFinancialSnapshot(
    params: CalculateSnapshotParams
): Promise<FinancialSnapshot> {
    const {
        homeCountry,
        procedureType,
        contingencyRate = DEFAULT_CONTINGENCY_RATE,
        signal,
    } = params;

    const targetCurrency = getCountryCurrency(homeCountry);
    const pkg = getClinicPackage(procedureType);

    // Fetch PPP and exchange rate concurrently
    const [pppResult, rateResult] = await Promise.all([
        fetchPPPMultiplier(homeCountry, signal),
        fetchExchangeRate('EUR', targetCurrency, signal),
    ]);

    const pppMultiplier = pppResult.multiplier;
    const eurToTarget = rateResult.rate;

    const normalisedProcedure = procedureType.toLowerCase().replace(/\s+/g, '-');
    const baselineUSD =
        HOME_PROCEDURE_BASELINES_USD[normalisedProcedure] ?? DEFAULT_HOME_BASELINE_USD;

    const homeStack = buildHomeStack(
        procedureType,
        baselineUSD,
        pppMultiplier,
        targetCurrency,
        eurToTarget,
        contingencyRate
    );

    const destinationStack = buildDestinationStack(
        pkg,
        eurToTarget,
        targetCurrency,
        contingencyRate
    );

    const savingsAbsolute = homeStack.total - destinationStack.total;
    const savingsPercentage =
        homeStack.total > 0 ? Math.round((savingsAbsolute / homeStack.total) * 100) : 0;

    const dataSource = rateResult.source === 'live' ? 'live' : 'cached';

    return {
        homeCountry,
        procedureType,
        estimatedHomeCost: homeStack.total,
        estimatedDestinationCost: destinationStack.total,
        currency: targetCurrency,
        exchangeRate: eurToTarget,
        exchangeRateTimestamp: new Date().toISOString(),
        pppMultiplier,
        savings: {
            absolute: savingsAbsolute,
            percentage: savingsPercentage,
            currency: targetCurrency,
        },
        homeStack,
        destinationStack,
        contingencyRate,
        dataSource,
        calculatedAt: new Date().toISOString(),
    };
}

// ── Export Helpers ──

export function formatFinancialAmount(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export interface CostSummaryExport {
    homeCountry: string;
    procedureType: string;
    currency: string;
    homeCostTotal: string;
    destinationCostTotal: string;
    savingsAbsolute: string;
    savingsPercentage: string;
    homeBreakdown: Array<{ label: string; amount: string }>;
    destinationBreakdown: Array<{ label: string; amount: string }>;
    generatedAt: string;
    disclaimer: string;
}

export function exportCostSummary(snapshot: FinancialSnapshot): CostSummaryExport {
    const fmt = (amount: number) => formatFinancialAmount(amount, snapshot.currency);

    return {
        homeCountry: snapshot.homeCountry,
        procedureType: snapshot.procedureType,
        currency: snapshot.currency,
        homeCostTotal: fmt(snapshot.estimatedHomeCost),
        destinationCostTotal: fmt(snapshot.estimatedDestinationCost),
        savingsAbsolute: fmt(snapshot.savings.absolute),
        savingsPercentage: `${snapshot.savings.percentage}%`,
        homeBreakdown: snapshot.homeStack.items.map((i) => ({
            label: i.label,
            amount: fmt(i.amount),
        })),
        destinationBreakdown: snapshot.destinationStack.items.map((i) => ({
            label: i.label,
            amount: fmt(i.amount),
        })),
        generatedAt: snapshot.calculatedAt,
        disclaimer:
            'Cost estimates are indicative only and based on market benchmarks. ' +
            'Final pricing is confirmed during your personalised consultation. ' +
            'Exchange rates are approximate and subject to change.',
    };
}
