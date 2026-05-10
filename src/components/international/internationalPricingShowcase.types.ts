/**
 * Shared contract: live “Transparent Pricing” rows resolved server-side from the AMC price catalog.
 */
export type InternationalShowcasePricingRow = {
    nameEn: string;
    displayMin: number;
    displayMax: number;
    recoveryDays: number;
    stayRecommendedDays: number;
};
