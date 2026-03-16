'use client';

import PriceManagerContainer from './price-manager/PriceManagerContainer';
import ProcedurePricingConfigEditor from './ProcedurePricingConfigEditor';

type PriceManagerUnifiedProps = {
    userRole?: string | null;
};

export default function PriceManagerUnified({ userRole }: PriceManagerUnifiedProps) {
    return (
        <PriceManagerContainer
            userRole={userRole}
            ProcedurePricingConfigEditorComponent={ProcedurePricingConfigEditor}
        />
    );
}
