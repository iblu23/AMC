'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

type DataRequestType =
    | 'access'
    | 'rectification'
    | 'erasure'
    | 'restriction'
    | 'portability'
    | 'objection'
    | 'withdraw_consent';

interface FormState {
    requestType: DataRequestType;
    fullName: string;
    email: string;
    phone: string;
    country: string;
    details: string;
    consentToIdentityVerification: boolean;
}

interface ComplianceStandard {
    code: string;
    status?: string;
}

interface ComplianceIndustryCodes {
    participationStatus?: string;
}

interface ApplicableStandards {
    standards: ComplianceStandard[];
    industryCodesOfConduct?: ComplianceIndustryCodes;
}

function toStatusTranslationKey(status?: string): string {
    switch (status) {
        case 'certified':
            return 'certified';
        case 'not_certified':
            return 'notCertified';
        case 'in_progress':
            return 'inProgress';
        case 'planned':
            return 'planned';
        case 'under_review':
            return 'underReview';
        default:
            return 'unknown';
    }
}

const initialState: FormState = {
    requestType: 'access',
    fullName: '',
    email: '',
    phone: '',
    country: '',
    details: '',
    consentToIdentityVerification: false,
};

export function PrivacyPolicyContent() {
    const t = useTranslations('privacyPolicy');
    const [formState, setFormState] = useState<FormState>(initialState);
    const [submitting, setSubmitting] = useState(false);
    const [successReference, setSuccessReference] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [applicableStandards, setApplicableStandards] = useState<ApplicableStandards | null>(
        null
    );

    const requestTypeOptions = useMemo(
        () =>
            (
                [
                    'access',
                    'rectification',
                    'erasure',
                    'restriction',
                    'portability',
                    'objection',
                    'withdraw_consent',
                ] as DataRequestType[]
            ).map((value) => ({ value, label: t(`requestForm.requestTypes.${value}`) })),
        [t]
    );

    const standardStatusByCode = useMemo(() => {
        const statusByCode = new Map<string, string>();

        for (const standard of applicableStandards?.standards ?? []) {
            if (standard.code && standard.status) {
                statusByCode.set(standard.code, standard.status);
            }
        }

        return statusByCode;
    }, [applicableStandards]);

    useEffect(() => {
        let cancelled = false;

        async function loadComplianceMetadata() {
            try {
                const response = await fetch('/api/privacy/requests', {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                    },
                });

                if (!response.ok) {
                    return;
                }

                const payload = (await response.json()) as {
                    success?: boolean;
                    data?: {
                        polishHealthcareCompliance?: {
                            applicableStandardsAndCertifications?: ApplicableStandards;
                        };
                    };
                };

                const standards =
                    payload.data?.polishHealthcareCompliance?.applicableStandardsAndCertifications;

                if (!cancelled && payload.success && standards) {
                    setApplicableStandards(standards);
                }
            } catch {
                return;
            }
        }

        void loadComplianceMetadata();

        return () => {
            cancelled = true;
        };
    }, []);

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitting(true);
        setErrorMessage(null);
        setSuccessReference(null);

        try {
            const response = await fetch('/api/privacy/requests', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formState,
                    locale: t('requestForm.localeCode'),
                }),
            });

            const payload = (await response.json()) as {
                success: boolean;
                error?: string;
                data?: { requestReference?: string };
            };

            if (!response.ok || !payload.success || !payload.data?.requestReference) {
                throw new Error(payload.error ?? t('requestForm.errors.submitFailed'));
            }

            setSuccessReference(payload.data.requestReference);
            setFormState(initialState);
        } catch (error) {
            setErrorMessage(
                error instanceof Error ? error.message : t('requestForm.errors.submitFailed')
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 [&_h1]:font-[family-name:var(--font-poltawski-nowy)] [&_h2]:font-[family-name:var(--font-poltawski-nowy)]">
            <h1 className="mb-8 text-3xl font-bold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-poltawski-nowy)] sm:text-4xl">
                {t('title')}
            </h1>
            <p className="mb-6 text-sm text-[var(--dark-plum,#2d202c)]/60">{t('lastUpdated')}</p>

            <section className="mb-8 rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-5">
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('intro')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-poltawski-nowy)]">
                    {t('lawfulBasis.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('lawfulBasis.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('lawfulBasis.items.consent')}</li>
                    <li>{t('lawfulBasis.items.contract')}</li>
                    <li>{t('lawfulBasis.items.legalObligation')}</li>
                    <li>{t('lawfulBasis.items.legitimateInterests')}</li>
                </ul>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('specialCategory.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('specialCategory.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dpo.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dpo.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dpia.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dpia.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dpa.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dpa.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('security.title')}
                </h2>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('security.items.encryption')}</li>
                    <li>{t('security.items.accessControl')}</li>
                    <li>{t('security.items.logging')}</li>
                    <li>{t('security.items.backups')}</li>
                </ul>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('retention.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('retention.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('polishHealthcareLaw.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('polishHealthcareLaw.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('polishHealthcareLaw.items.patientRightsAct')}</li>
                    <li>{t('polishHealthcareLaw.items.ehrSecurity')}</li>
                    <li>{t('polishHealthcareLaw.items.ehrInteroperability')}</li>
                </ul>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('medicalRetention.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('medicalRetention.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('medicalRetention.items.standardWindow')}</li>
                    <li>{t('medicalRetention.items.legalExceptions')}</li>
                </ul>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('leastPrivilege.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('leastPrivilege.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('healthcareInfoSystemLaw.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('healthcareInfoSystemLaw.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('codeOfConduct.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('codeOfConduct.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('standards.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('standards.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>
                        {t('standards.items.iso27001')}
                        {applicableStandards && (
                            <span className="text-[var(--dark-plum,#2d202c)]/60">
                                {' '}
                                ({t('standards.status.label')}:{' '}
                                {t(
                                    `standards.status.values.${toStatusTranslationKey(standardStatusByCode.get('ISO/IEC 27001'))}`
                                )}
                                )
                            </span>
                        )}
                    </li>
                    <li>
                        {t('standards.items.iso27701')}
                        {applicableStandards && (
                            <span className="text-[var(--dark-plum,#2d202c)]/60">
                                {' '}
                                ({t('standards.status.label')}:{' '}
                                {t(
                                    `standards.status.values.${toStatusTranslationKey(standardStatusByCode.get('ISO/IEC 27701'))}`
                                )}
                                )
                            </span>
                        )}
                    </li>
                    <li>
                        {t('standards.items.iso9001')}
                        {applicableStandards && (
                            <span className="text-[var(--dark-plum,#2d202c)]/60">
                                {' '}
                                ({t('standards.status.label')}:{' '}
                                {t(
                                    `standards.status.values.${toStatusTranslationKey(standardStatusByCode.get('ISO 9001'))}`
                                )}
                                )
                            </span>
                        )}
                    </li>
                    <li>
                        {t('standards.items.industryCodes')}
                        {applicableStandards && (
                            <span className="text-[var(--dark-plum,#2d202c)]/60">
                                {' '}
                                ({t('standards.status.label')}:{' '}
                                {t(
                                    `standards.status.values.${toStatusTranslationKey(applicableStandards.industryCodesOfConduct?.participationStatus)}`
                                )}
                                )
                            </span>
                        )}
                    </li>
                </ul>
            </section>

            <section className="mb-10">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('rights.title')}
                </h2>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('rights.items.access')}</li>
                    <li>{t('rights.items.rectification')}</li>
                    <li>{t('rights.items.erasure')}</li>
                    <li>{t('rights.items.restriction')}</li>
                    <li>{t('rights.items.portability')}</li>
                    <li>{t('rights.items.objection')}</li>
                </ul>
            </section>

            <section className="mb-8 rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-6">
                <h2 className="mb-4 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('requestForm.title')}
                </h2>
                <p className="mb-6 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('requestForm.description')}
                </p>

                <form onSubmit={onSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                            {t('requestForm.fields.requestType')}
                        </label>
                        <select
                            value={formState.requestType}
                            onChange={(event) =>
                                setFormState((prev) => ({
                                    ...prev,
                                    requestType: event.target.value as DataRequestType,
                                }))
                            }
                            className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                        >
                            {requestTypeOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                                {t('requestForm.fields.fullName')}
                            </label>
                            <input
                                required
                                value={formState.fullName}
                                onChange={(event) =>
                                    setFormState((prev) => ({
                                        ...prev,
                                        fullName: event.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                                {t('requestForm.fields.email')}
                            </label>
                            <input
                                type="email"
                                required
                                value={formState.email}
                                onChange={(event) =>
                                    setFormState((prev) => ({ ...prev, email: event.target.value }))
                                }
                                className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                                {t('requestForm.fields.phone')}
                            </label>
                            <input
                                value={formState.phone}
                                onChange={(event) =>
                                    setFormState((prev) => ({ ...prev, phone: event.target.value }))
                                }
                                className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                                {t('requestForm.fields.country')}
                            </label>
                            <input
                                value={formState.country}
                                onChange={(event) =>
                                    setFormState((prev) => ({
                                        ...prev,
                                        country: event.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-[var(--dark-plum,#2d202c)]">
                            {t('requestForm.fields.details')}
                        </label>
                        <textarea
                            rows={4}
                            value={formState.details}
                            onChange={(event) =>
                                setFormState((prev) => ({ ...prev, details: event.target.value }))
                            }
                            className="w-full rounded-lg border border-[var(--dark-plum,#2d202c)]/20 bg-white/80 px-3 py-2 text-sm"
                        />
                    </div>

                    <label className="flex items-start gap-2 text-sm text-[var(--dark-plum,#2d202c)]/80">
                        <input
                            type="checkbox"
                            checked={formState.consentToIdentityVerification}
                            onChange={(event) =>
                                setFormState((prev) => ({
                                    ...prev,
                                    consentToIdentityVerification: event.target.checked,
                                }))
                            }
                            className="mt-1"
                        />
                        <span>{t('requestForm.fields.identityConsent')}</span>
                    </label>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-full bg-[var(--beige-richest-hex,#cea277)] px-6 py-2.5 text-sm font-medium text-[var(--dark-plum,#2d202c)] shadow-md transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting ? t('requestForm.submitting') : t('requestForm.submit')}
                    </button>
                </form>

                {successReference && (
                    <p className="mt-4 text-sm text-emerald-700">
                        {t('requestForm.success', { reference: successReference })}
                    </p>
                )}
                {errorMessage && <p className="mt-4 text-sm text-red-700">{errorMessage}</p>}
            </section>

            <section>
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('contact.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('contact.content')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    <Link
                        href="/polityka-cookies"
                        className="underline hover:text-[var(--beige-richest-hex,#cea277)]"
                    >
                        {t('contact.cookiePolicyLink')}
                    </Link>
                </p>
            </section>
        </article>
    );
}
