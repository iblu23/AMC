'use client';

import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    Plane,
    Hotel,
    Car,
    Heart,
    Leaf,
    CreditCard,
    Luggage,
    Globe,
    Download,
    Mail,
    Calendar,
    Shield,
    ExternalLink,
} from 'lucide-react';
import { GlassCard } from './shared/GlassFormElements';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import {
    estimateCarbonFootprint,
    generatePackingList,
    formatCurrency,
    calculateCostBreakdown,
} from '@/domains/medical-travel/services';
import type { CostBreakdown, MonetaryAmount } from '@/domains/medical-travel/types';

interface DossierSection {
    id: string;
    icon: React.ReactNode;
    title: string;
    content: React.ReactNode;
}

interface DossierExportPayload {
    generatedAt: string;
    medical: {
        procedure: string;
        complexity: string;
        urgency: string;
    };
    destination: {
        clinic: string;
        city: string;
        country: string;
    };
    schedule: {
        arrival: string;
        departure: string;
        preOpDays: number;
        postOpDays: number;
    };
    mobility: {
        cabinClass: string;
        originLocationCode: string;
        destinationLocationCode: string;
        routeEstimate: {
            distanceText: string;
            baseDurationText: string;
            bufferedDurationText: string;
            safetyBufferMinutes: number;
            directionsUrl: string | null;
        } | null;
        selectedFlightOffer: {
            id: string;
            airlineCodes: string[];
            route: string;
            duration: string;
            price: {
                total: string;
                currency: string;
            };
        } | null;
    };
    costBreakdown: CostBreakdown;
}

export function TravelDossier() {
    const { t } = useTranslation();
    const state = useMedicalTravelWizard();
    const [emailSending, setEmailSending] = useState(false);
    const [emailStatus, setEmailStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [emailMessage, setEmailMessage] = useState('');

    const costBreakdown = useMemo(
        () =>
            calculateCostBreakdown(15000, 2800, 4200, 600, 80, 1200, 3500, 45, 'EUR', 'PLN', 4.32),
        []
    );

    const carbonFootprint = useMemo(() => estimateCarbonFootprint(2400, 10, 120), []);

    const packingList = useMemo(
        () =>
            generatePackingList(
                state.medicalAssessment.primaryProcedure?.category ?? 'plastic-surgery',
                'temperate',
                state.temporalPlan.postOpDays ?? 7,
                'fully-mobile'
            ),
        [state.medicalAssessment.primaryProcedure?.category, state.temporalPlan.postOpDays]
    );

    const procedureName =
        state.medicalAssessment.primaryProcedure?.name ??
        t('medicalTravel.dossier.procedurePending');
    const clinicName =
        state.destination.selectedClinic?.name ?? t('medicalTravel.dossier.clinicPending');

    const selectedFlightOffer = state.mobilityPlan.selectedFlightOffer;
    const selectedFlightPrice = useMemo<MonetaryAmount | null>(() => {
        if (!selectedFlightOffer) {
            return null;
        }

        const amount = Number.parseFloat(selectedFlightOffer.totalPrice);
        if (!Number.isFinite(amount)) {
            return null;
        }

        return {
            amount,
            currency: selectedFlightOffer.currency,
        };
    }, [selectedFlightOffer]);

    const dossierExportPayload = useMemo<DossierExportPayload>(
        () => ({
            generatedAt: new Date().toISOString(),
            medical: {
                procedure: procedureName,
                complexity: state.medicalAssessment.primaryProcedure?.complexityLevel ?? '—',
                urgency: state.medicalAssessment.urgencyLevel ?? '—',
            },
            destination: {
                clinic: clinicName,
                city: state.destination.selectedClinic?.city ?? '—',
                country: state.destination.selectedClinic?.country ?? '—',
            },
            schedule: {
                arrival: state.temporalPlan.preferredDateRange?.start ?? '—',
                departure: state.temporalPlan.preferredDateRange?.end ?? '—',
                preOpDays: state.temporalPlan.preOpDays ?? 1,
                postOpDays: state.temporalPlan.postOpDays ?? 7,
            },
            mobility: {
                cabinClass: state.mobilityPlan.flightPlan?.cabinClass ?? '—',
                originLocationCode: state.mobilityPlan.originLocationCode ?? '—',
                destinationLocationCode: state.mobilityPlan.destinationLocationCode ?? '—',
                routeEstimate: state.mobilityPlan.routeEstimate
                    ? {
                          distanceText: state.mobilityPlan.routeEstimate.distanceText,
                          baseDurationText: state.mobilityPlan.routeEstimate.baseDurationText,
                          bufferedDurationText:
                              state.mobilityPlan.routeEstimate.bufferedDurationText,
                          safetyBufferMinutes: state.mobilityPlan.routeEstimate.safetyBufferMinutes,
                          directionsUrl:
                              state.mobilityPlan.routeEstimate.directions?.mapsUrl ?? null,
                      }
                    : null,
                selectedFlightOffer: selectedFlightOffer
                    ? {
                          id: selectedFlightOffer.id,
                          airlineCodes: selectedFlightOffer.airlineCodes,
                          route: `${selectedFlightOffer.originIata} → ${selectedFlightOffer.destinationIata}`,
                          duration: selectedFlightOffer.duration,
                          price: {
                              total: selectedFlightOffer.totalPrice,
                              currency: selectedFlightOffer.currency,
                          },
                      }
                    : null,
            },
            costBreakdown,
        }),
        [
            clinicName,
            costBreakdown,
            procedureName,
            selectedFlightOffer,
            state.destination.selectedClinic?.city,
            state.destination.selectedClinic?.country,
            state.medicalAssessment.primaryProcedure?.complexityLevel,
            state.medicalAssessment.urgencyLevel,
            state.mobilityPlan.destinationLocationCode,
            state.mobilityPlan.flightPlan?.cabinClass,
            state.mobilityPlan.originLocationCode,
            state.mobilityPlan.routeEstimate,
            state.temporalPlan.postOpDays,
            state.temporalPlan.preOpDays,
            state.temporalPlan.preferredDateRange?.end,
            state.temporalPlan.preferredDateRange?.start,
        ]
    );

    const handleDownloadJson = useCallback(() => {
        const blob = new Blob([JSON.stringify(dossierExportPayload, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `amc-travel-dossier-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }, [dossierExportPayload]);

    const handleDownloadPdf = useCallback(() => {
        const printablePayload = JSON.stringify(dossierExportPayload, null, 2)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');

        const printWindow = window.open('', '_blank', 'noopener,noreferrer,width=960,height=720');
        if (!printWindow) {
            return;
        }

        printWindow.document.write(`
            <html>
                <head>
                    <title>AMC Travel Dossier</title>
                    <style>
                        body { font-family: Inter, Arial, sans-serif; padding: 24px; color: #222; }
                        h1 { font-size: 20px; margin-bottom: 8px; }
                        p { font-size: 12px; color: #666; margin-bottom: 16px; }
                        pre { font-size: 11px; line-height: 1.45; white-space: pre-wrap; word-break: break-word; border: 1px solid #ddd; border-radius: 8px; padding: 12px; }
                    </style>
                </head>
                <body>
                    <h1>AMC Medical Travel Dossier</h1>
                    <p>Generated ${new Date().toISOString()}</p>
                    <pre>${printablePayload}</pre>
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    }, [dossierExportPayload]);

    const handleEmailDossier = useCallback(async () => {
        setEmailSending(true);
        setEmailStatus('idle');
        setEmailMessage('');

        try {
            const response = await fetch('/api/medical-travel/dossier/email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ dossier: dossierExportPayload }),
            });

            const payload = (await response.json().catch(() => null)) as {
                success?: boolean;
                error?: string;
            } | null;

            if (!response.ok || !payload?.success) {
                setEmailStatus('error');
                setEmailMessage(
                    payload?.error ??
                        t('medicalTravel.dossier.emailFailed', 'Unable to email dossier')
                );
                return;
            }

            setEmailStatus('success');
            setEmailMessage(t('medicalTravel.dossier.emailSent', 'Dossier email sent'));
        } catch {
            setEmailStatus('error');
            setEmailMessage(t('medicalTravel.dossier.emailFailed', 'Unable to email dossier'));
        } finally {
            setEmailSending(false);
        }
    }, [dossierExportPayload, t]);

    const sections: DossierSection[] = [
        {
            id: 'medical',
            icon: <Heart className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.medical'),
            content: (
                <div className="space-y-3">
                    <InfoRow label={t('medicalTravel.dossier.procedure')} value={procedureName} />
                    <InfoRow
                        label={t('medicalTravel.dossier.complexity')}
                        value={state.medicalAssessment.primaryProcedure?.complexityLevel ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.urgency')}
                        value={state.medicalAssessment.urgencyLevel ?? '—'}
                    />
                </div>
            ),
        },
        {
            id: 'destination',
            icon: <Globe className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.destination'),
            content: (
                <div className="space-y-3">
                    <InfoRow label={t('medicalTravel.dossier.clinic')} value={clinicName} />
                    <InfoRow
                        label={t('medicalTravel.dossier.location')}
                        value={
                            state.destination.selectedClinic
                                ? `${state.destination.selectedClinic.city}, ${state.destination.selectedClinic.country}`
                                : '—'
                        }
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.accreditation')}
                        value={
                            state.destination.selectedClinic?.accreditations
                                ?.filter((a) => a.status === 'active')
                                .map((a) => a.body)
                                .join(', ') ?? '—'
                        }
                    />
                </div>
            ),
        },
        {
            id: 'schedule',
            icon: <Calendar className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.schedule'),
            content: (
                <div className="space-y-3">
                    <InfoRow
                        label={t('medicalTravel.dossier.arrival')}
                        value={state.temporalPlan.preferredDateRange?.start ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.departure')}
                        value={state.temporalPlan.preferredDateRange?.end ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.preOpDays')}
                        value={String(state.temporalPlan.preOpDays ?? 1)}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.postOpDays')}
                        value={String(state.temporalPlan.postOpDays ?? 7)}
                    />
                </div>
            ),
        },
        {
            id: 'flights',
            icon: <Plane className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.flights'),
            content: (
                <div className="space-y-3">
                    <InfoRow
                        label={t('medicalTravel.dossier.cabinClass')}
                        value={state.mobilityPlan.flightPlan?.cabinClass ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.route', 'Route')}
                        value={
                            selectedFlightOffer
                                ? `${selectedFlightOffer.originIata} → ${selectedFlightOffer.destinationIata}`
                                : '—'
                        }
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.airline', 'Airline')}
                        value={selectedFlightOffer?.airlineCodes.join(', ') ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.duration', 'Duration')}
                        value={selectedFlightOffer?.duration ?? '—'}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.cost')}
                        value={
                            selectedFlightPrice
                                ? formatCurrency(selectedFlightPrice)
                                : formatCurrency(costBreakdown.flights)
                        }
                    />
                </div>
            ),
        },
        {
            id: 'accommodation',
            icon: <Hotel className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.accommodation'),
            content: (
                <div className="space-y-3">
                    <InfoRow
                        label={t('medicalTravel.dossier.property')}
                        value={t('medicalTravel.dossier.luxuryRecovery')}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.cost')}
                        value={formatCurrency(costBreakdown.accommodation)}
                    />
                </div>
            ),
        },
        {
            id: 'transport',
            icon: <Car className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.transport'),
            content: (
                <div className="space-y-3">
                    <InfoRow
                        label={t('medicalTravel.dossier.vehicleType')}
                        value={
                            state.mobilityPlan.groundTransport?.transfers?.[0]?.vehicleType ?? '—'
                        }
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.cost')}
                        value={formatCurrency(costBreakdown.groundTransport)}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.transferEstimate', 'Transfer estimate')}
                        value={
                            state.mobilityPlan.routeEstimate
                                ? `${state.mobilityPlan.routeEstimate.distanceText} • ${state.mobilityPlan.routeEstimate.bufferedDurationText}`
                                : '—'
                        }
                    />
                </div>
            ),
        },
        {
            id: 'carbon',
            icon: <Leaf className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.carbon'),
            content: (
                <div className="space-y-3">
                    <InfoRow
                        label={t('medicalTravel.dossier.totalEmissions')}
                        value={`${carbonFootprint.totalKgCO2e} kg CO₂e`}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.offsetCost')}
                        value={formatCurrency(carbonFootprint.offsetCost)}
                    />
                    <InfoRow
                        label={t('medicalTravel.dossier.offsetProvider')}
                        value={carbonFootprint.offsetProvider}
                    />
                </div>
            ),
        },
        {
            id: 'budget',
            icon: <CreditCard className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.budget'),
            content: (
                <div className="space-y-2">
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.medical')}
                        amount={costBreakdown.medical}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.flights')}
                        amount={costBreakdown.flights}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.accommodation')}
                        amount={costBreakdown.accommodation}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.transport')}
                        amount={costBreakdown.groundTransport}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.concierge')}
                        amount={costBreakdown.conciergeServices}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.insurance')}
                        amount={costBreakdown.insurance}
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.carbonOffset')}
                        amount={costBreakdown.carbonOffset}
                    />
                    <div className="h-px bg-foreground/10 my-2" />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.subtotal')}
                        amount={costBreakdown.subtotal}
                        bold
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.taxes')}
                        amount={costBreakdown.taxesAndFees}
                    />
                    <div className="h-px bg-foreground/10 my-2" />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.total')}
                        amount={costBreakdown.total}
                        bold
                        highlight
                    />
                    <CostRow
                        label={t('medicalTravel.dossier.costLabels.localCurrency')}
                        amount={costBreakdown.localCurrencyTotal}
                        muted
                    />
                </div>
            ),
        },
        {
            id: 'packing',
            icon: <Luggage className="w-4 h-4" />,
            title: t('medicalTravel.dossier.sections.packing'),
            content: (
                <div className="space-y-3">
                    {(['essential', 'recommended', 'optional'] as const).map((necessity) => {
                        const items = packingList.filter((i) => i.necessity === necessity);
                        if (items.length === 0) return null;
                        return (
                            <div key={necessity}>
                                <p className="text-[10px] font-semibold tracking-wider uppercase text-foreground/50 mb-1.5 capitalize">
                                    {necessity}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {items.map((item) => (
                                        <span
                                            key={item.name}
                                            className={`px-2 py-0.5 rounded-full text-[10px] border ${
                                                necessity === 'essential'
                                                    ? 'bg-red-50 dark:bg-red-900/10 border-red-200/30 text-red-700 dark:text-red-300'
                                                    : necessity === 'recommended'
                                                      ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200/30 text-amber-700 dark:text-amber-300'
                                                      : 'bg-foreground/5 border-foreground/10 text-foreground/50'
                                            }`}
                                        >
                                            {item.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ),
        },
    ];

    return (
        <div className="w-full max-w-5xl mx-auto space-y-8">
            {/* Dossier Header */}
            <div className="text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-50 dark:bg-green-900/10 border border-green-200/30 dark:border-green-800/20 text-green-700 dark:text-green-300 text-xs font-medium tracking-wider uppercase mb-4">
                        <Shield className="w-3.5 h-3.5" />
                        {t('medicalTravel.dossier.generated')}
                    </div>
                    <h2 className="font-script text-2xl sm:text-3xl font-semibold tracking-tight text-foreground mb-2">
                        {t('medicalTravel.dossier.title')}
                    </h2>
                    <p className="text-sm text-foreground/50 max-w-md mx-auto">
                        {t('medicalTravel.dossier.subtitle')}
                    </p>
                </motion.div>
            </div>

            {/* Dossier Sections Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sections.map((section, index) => (
                    <motion.div
                        key={section.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.08, duration: 0.4 }}
                        className={section.id === 'budget' ? 'md:col-span-2' : ''}
                    >
                        <GlassCard>
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-lg bg-[var(--beige-richest-hex,#cea277)]/8 flex items-center justify-center text-[var(--beige-richest-hex,#cea277)]">
                                        {section.icon}
                                    </div>
                                    <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                                        {section.title}
                                    </h3>
                                </div>
                                {section.content}
                            </div>
                        </GlassCard>
                    </motion.div>
                ))}
            </div>

            {/* Action Buttons */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.4 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4"
            >
                <button
                    onClick={handleDownloadPdf}
                    className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium tracking-wider uppercase bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-[#b8925e] text-white shadow-lg hover:shadow-xl transition-shadow"
                >
                    <Download className="w-4 h-4" />
                    {t('medicalTravel.dossier.downloadPdf')}
                </button>
                <button
                    onClick={() => void handleEmailDossier()}
                    disabled={emailSending}
                    className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium tracking-wider uppercase border border-foreground/15 text-foreground/70 hover:text-foreground hover:border-foreground/25 transition-colors disabled:opacity-60"
                >
                    <Mail className="w-4 h-4" />
                    {emailSending
                        ? t('medicalTravel.dossier.sendingEmail', 'Sending...')
                        : t('medicalTravel.dossier.emailDossier')}
                </button>
                <button
                    onClick={handleDownloadJson}
                    className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium tracking-wider uppercase border border-foreground/15 text-foreground/70 hover:text-foreground hover:border-foreground/25 transition-colors"
                >
                    <ExternalLink className="w-4 h-4" />
                    {t('medicalTravel.dossier.shareableLink')}
                </button>
            </motion.div>

            {emailStatus !== 'idle' && (
                <p
                    className={`text-center text-xs ${emailStatus === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                >
                    {emailMessage}
                </p>
            )}
        </div>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-foreground/50">{label}</span>
            <span className="text-xs font-medium text-foreground text-right">{value}</span>
        </div>
    );
}

function CostRow({
    label,
    amount,
    bold,
    highlight,
    muted,
}: {
    label: string;
    amount: MonetaryAmount;
    bold?: boolean;
    highlight?: boolean;
    muted?: boolean;
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span
                className={`text-xs ${bold ? 'font-semibold text-foreground' : muted ? 'text-foreground/40' : 'text-foreground/60'}`}
            >
                {label}
            </span>
            <span
                className={`text-xs ${
                    highlight
                        ? 'font-bold text-[var(--beige-richest-hex,#cea277)] text-base'
                        : bold
                          ? 'font-semibold text-foreground'
                          : muted
                            ? 'text-foreground/40'
                            : 'font-medium text-foreground'
                }`}
            >
                {formatCurrency(amount)}
            </span>
        </div>
    );
}
