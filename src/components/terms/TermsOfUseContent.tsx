import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export async function TermsOfUseContent() {
    const t = await getTranslations('termsOfUse');

    return (
        <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 [&_h1]:font-[family-name:var(--font-poltawski-nowy)] [&_h2]:font-[family-name:var(--font-poltawski-nowy)]">
            <h1 className="mb-8 text-3xl font-bold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)] sm:text-4xl">
                {t('title')}
            </h1>
            <p className="mb-6 text-sm text-[var(--dark-plum,#2d202c)]/60">
                {t('lastUpdated')}
            </p>

            {/* Introduction */}
            <section className="mb-8 rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-5">
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('intro')}
                </p>
            </section>

            {/* 1. Definitions */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('definitions.title')}
                </h2>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('definitions.items.platform')}</li>
                    <li>{t('definitions.items.operator')}</li>
                    <li>{t('definitions.items.user')}</li>
                    <li>{t('definitions.items.patient')}</li>
                    <li>{t('definitions.items.services')}</li>
                    <li>{t('definitions.items.content')}</li>
                    <li>{t('definitions.items.personalData')}</li>
                    <li>{t('definitions.items.healthData')}</li>
                </ul>
            </section>

            {/* 2. Acceptance */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('acceptance.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('acceptance.content')}
                </p>
            </section>

            {/* 3. Eligibility */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('eligibility.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('eligibility.content')}
                </p>
            </section>

            {/* 4. Platform Services */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('platformServices.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('platformServices.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('platformServices.items.information')}</li>
                    <li>{t('platformServices.items.booking')}</li>
                    <li>{t('platformServices.items.consultation')}</li>
                    <li>{t('platformServices.items.gallery')}</li>
                    <li>{t('platformServices.items.contact')}</li>
                </ul>
            </section>

            {/* 5. Medical Disclaimer */}
            <section className="mb-8 rounded-xl border border-[var(--beige-richest-hex,#cea277)]/30 bg-[var(--beige-richest-hex,#cea277)]/5 p-5">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('medicalDisclaimer.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('medicalDisclaimer.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('medicalDisclaimer.items.noSubstitute')}</li>
                    <li>{t('medicalDisclaimer.items.informedConsent')}</li>
                    <li>{t('medicalDisclaimer.items.individualResults')}</li>
                </ul>
            </section>

            {/* 6. User Obligations */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('userObligations.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('userObligations.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('userObligations.items.accurateInfo')}</li>
                    <li>{t('userObligations.items.lawfulUse')}</li>
                    <li>{t('userObligations.items.noInterference')}</li>
                    <li>{t('userObligations.items.confidentiality')}</li>
                    <li>{t('userObligations.items.noScraping')}</li>
                </ul>
            </section>

            {/* 7. Account and Authentication */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('accountSecurity.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('accountSecurity.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('accountSecurity.items.credentials')}</li>
                    <li>{t('accountSecurity.items.twoFactor')}</li>
                    <li>{t('accountSecurity.items.sessionManagement')}</li>
                    <li>{t('accountSecurity.items.breachNotification')}</li>
                </ul>
            </section>

            {/* 8. Data Protection & GDPR */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dataProtection.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dataProtection.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('dataProtection.items.lawfulness')}</li>
                    <li>{t('dataProtection.items.purposeLimitation')}</li>
                    <li>{t('dataProtection.items.dataMinimization')}</li>
                    <li>{t('dataProtection.items.accuracy')}</li>
                    <li>{t('dataProtection.items.storageLimitation')}</li>
                    <li>{t('dataProtection.items.integrity')}</li>
                    <li>{t('dataProtection.items.accountability')}</li>
                </ul>
                <p className="mt-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dataProtection.privacyPolicyLink')}
                    <Link
                        href="/polityka-prywatnosci"
                        className="ml-1 underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                    >
                        {t('dataProtection.privacyPolicyLinkText')}
                    </Link>
                </p>
            </section>

            {/* 9. HIPAA Compliance */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('hipaa.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('hipaa.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('hipaa.items.phi')}</li>
                    <li>{t('hipaa.items.minimumNecessary')}</li>
                    <li>{t('hipaa.items.safeguards')}</li>
                    <li>{t('hipaa.items.breachNotification')}</li>
                    <li>{t('hipaa.items.businessAssociate')}</li>
                    <li>{t('hipaa.items.patientRights')}</li>
                </ul>
            </section>

            {/* 10. ISO Compliance */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('isoCompliance.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('isoCompliance.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('isoCompliance.items.iso27001')}</li>
                    <li>{t('isoCompliance.items.iso27701')}</li>
                    <li>{t('isoCompliance.items.iso9001')}</li>
                    <li>{t('isoCompliance.items.iso27018')}</li>
                </ul>
            </section>

            {/* 11. Polish Healthcare Law */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('polishLaw.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('polishLaw.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('polishLaw.items.patientRights')}</li>
                    <li>{t('polishLaw.items.medicalRecords')}</li>
                    <li>{t('polishLaw.items.informedConsent')}</li>
                    <li>{t('polishLaw.items.healthcareActivity')}</li>
                </ul>
            </section>

            {/* 12. Health Data Processing */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('healthData.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('healthData.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('healthData.items.explicitConsent')}</li>
                    <li>{t('healthData.items.medicalNecessity')}</li>
                    <li>{t('healthData.items.vitalInterests')}</li>
                    <li>{t('healthData.items.publicHealth')}</li>
                </ul>
            </section>

            {/* 13. Security Measures */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('securityMeasures.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('securityMeasures.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('securityMeasures.items.encryption')}</li>
                    <li>{t('securityMeasures.items.accessControl')}</li>
                    <li>{t('securityMeasures.items.auditLogging')}</li>
                    <li>{t('securityMeasures.items.waf')}</li>
                    <li>{t('securityMeasures.items.incidentResponse')}</li>
                    <li>{t('securityMeasures.items.backups')}</li>
                </ul>
            </section>

            {/* 14. Data Subject Rights */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dataSubjectRights.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dataSubjectRights.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('dataSubjectRights.items.access')}</li>
                    <li>{t('dataSubjectRights.items.rectification')}</li>
                    <li>{t('dataSubjectRights.items.erasure')}</li>
                    <li>{t('dataSubjectRights.items.restriction')}</li>
                    <li>{t('dataSubjectRights.items.portability')}</li>
                    <li>{t('dataSubjectRights.items.objection')}</li>
                    <li>{t('dataSubjectRights.items.withdrawConsent')}</li>
                    <li>{t('dataSubjectRights.items.complaint')}</li>
                </ul>
            </section>

            {/* 15. Data Retention */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('dataRetention.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('dataRetention.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('dataRetention.items.medicalRecords')}</li>
                    <li>{t('dataRetention.items.contractual')}</li>
                    <li>{t('dataRetention.items.consent')}</li>
                    <li>{t('dataRetention.items.legal')}</li>
                </ul>
            </section>

            {/* 16. International Transfers */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('internationalTransfers.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('internationalTransfers.content')}
                </p>
            </section>

            {/* 17. Intellectual Property */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('intellectualProperty.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('intellectualProperty.content')}
                </p>
            </section>

            {/* 18. Cookies */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('cookies.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('cookies.content')}
                    <Link
                        href="/polityka-cookies"
                        className="ml-1 underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                    >
                        {t('cookies.linkText')}
                    </Link>
                </p>
            </section>

            {/* 19. Third-Party Links */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('thirdPartyLinks.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('thirdPartyLinks.content')}
                </p>
            </section>

            {/* 20. Limitation of Liability */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('liability.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('liability.content')}
                </p>
            </section>

            {/* 21. Indemnification */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('indemnification.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('indemnification.content')}
                </p>
            </section>

            {/* 22. Data Breach Notification */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('breachNotification.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('breachNotification.content')}
                </p>
                <ul className="list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>{t('breachNotification.items.gdpr72hours')}</li>
                    <li>{t('breachNotification.items.hipaa60days')}</li>
                    <li>{t('breachNotification.items.affectedParties')}</li>
                    <li>{t('breachNotification.items.supervisoryAuthority')}</li>
                </ul>
            </section>

            {/* 23. Termination */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('termination.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('termination.content')}
                </p>
            </section>

            {/* 24. Changes to Terms */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('changes.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('changes.content')}
                </p>
            </section>

            {/* 25. Governing Law */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('governingLaw.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('governingLaw.content')}
                </p>
            </section>

            {/* 26. Dispute Resolution */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('disputeResolution.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('disputeResolution.content')}
                </p>
            </section>

            {/* 27. Severability */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('severability.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('severability.content')}
                </p>
            </section>

            {/* 28. Accessibility */}
            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('accessibility.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('accessibility.content')}
                </p>
            </section>

            {/* 29. Contact */}
            <section className="mb-8 rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-5">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('contact.title')}
                </h2>
                <p className="mb-3 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('contact.content')}
                </p>
                <address className="not-italic text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/70">
                    <p className="font-medium text-[var(--dark-plum,#2d202c)]">
                        Art Medical Center
                    </p>
                    <p>ul. Mariana Langiewicza 28/U1</p>
                    <p>70-263 Szczecin, Polska</p>
                    <p className="mt-2">
                        E-mail:{' '}
                        <a
                            href="mailto:amc@artmedicalcenter.eu"
                            className="underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                        >
                            amc@artmedicalcenter.eu
                        </a>
                    </p>
                    <p>
                        Tel:{' '}
                        <a
                            href="tel:+48918202020"
                            className="underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                        >
                            +48 91 820 20 20
                        </a>
                    </p>
                </address>
            </section>

            {/* Related Legal Documents */}
            <section className="rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-5">
                <h2 className="mb-3 text-lg font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('relatedDocuments.title')}
                </h2>
                <ul className="space-y-2">
                    <li>
                        <Link
                            href="/polityka-prywatnosci"
                            className="text-sm underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                        >
                            {t('relatedDocuments.privacyPolicy')}
                        </Link>
                    </li>
                    <li>
                        <Link
                            href="/polityka-cookies"
                            className="text-sm underline text-[var(--beige-richest-hex,#cea277)] hover:text-[var(--dark-plum,#2d202c)] transition-colors"
                        >
                            {t('relatedDocuments.cookiePolicy')}
                        </Link>
                    </li>
                </ul>
            </section>
        </article>
    );
}
