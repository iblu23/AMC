'use client';

import PriceManager from './price-manager/PriceManager';
import ProcedurePricingConfigEditor from './ProcedurePricingConfigEditor';

type PriceManagerUnifiedProps = {
    userRole?: string | null;
};

export default function PriceManagerUnified({ userRole }: PriceManagerUnifiedProps) {
    return <PriceManager userRole={userRole} PricingConfigEditor={ProcedurePricingConfigEditor} />;
}
