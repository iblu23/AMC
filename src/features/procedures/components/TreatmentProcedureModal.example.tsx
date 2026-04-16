'use client';

import { useState } from 'react';
import TreatmentProcedureModal, {
    type ModalState,
    type Treatment,
} from '@/features/procedures/components/TreatmentProcedureModal';
import { mockTreatments } from '@/features/procedures/mocks/treatments.mock';

export default function TreatmentProcedureModalExample() {
    const [modalState, setModalState] = useState<ModalState | null>(null);

    const selectedTreatment: Treatment = mockTreatments[0];

    return (
        <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Treatment Modal Example</h2>
            <p className="text-sm text-slate-700">
                Parent sync state: {modalState?.isOpen ? 'open' : 'closed'}
            </p>
            <TreatmentProcedureModal
                treatment={selectedTreatment}
                onStateChange={setModalState}
                lazyLoadHeavyContent
                triggerElement={
                    <span className="rounded-full border border-slate-700/30 bg-white/80 px-5 py-3 text-sm font-medium text-slate-900 shadow-sm transition duration-200 ease-in-out hover:bg-white">
                        Open treatment profile
                    </span>
                }
            />
        </section>
    );
}
