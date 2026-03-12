import { NextRequest, NextResponse } from 'next/server';
import { getExchangeRateSettings } from '@/server/services/exchangeRateSettingsService';

/**
 * Get exchange rate settings - returns fixed settings
 */
export async function getExchangeRateSettingsController() {
    try {
        const data = await getExchangeRateSettings();
        return NextResponse.json({ success: true, data });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Failed to fetch exchange rate settings' },
            { status: 500 }
        );
    }
}

/**
 * Update exchange rate settings - disabled, settings are now fixed
 * @deprecated This function is no longer operational
 */
export async function updateExchangeRateSettingsController(
    _request: NextRequest,
    _actor?: {
        id?: number;
    }
) {
    return NextResponse.json(
        { success: false, error: 'Exchange rate settings are now fixed and cannot be modified' },
        { status: 403 }
    );
}
