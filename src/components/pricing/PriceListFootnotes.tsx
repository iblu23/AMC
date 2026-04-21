'use client';

import { motion } from 'framer-motion';
import type { PricelistAnimationConfig } from '@/hooks/usePricelistAnimations';

type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

type PriceListFootnotesProps = {
    isLoading: boolean;
    totalProcedures: number;
    t: TranslateFn;
    animConfig: PricelistAnimationConfig;
    procedureAndCategoryNameFontFamily: string;
    procedureDisplayFontFamily: string;
};

export function PriceListFootnotes({
    isLoading,
    totalProcedures,
    t,
    animConfig,
    procedureAndCategoryNameFontFamily,
    procedureDisplayFontFamily,
}: PriceListFootnotesProps) {
    return (
        <>
            {!isLoading && (
                <section
                    aria-label={t(
                        'pricing.importantInfoAria',
                        'Important information about the AMC price list'
                    )}
                    className="relative mt-10 overflow-hidden rounded-[2rem] amc-glass amc-grain transition-shadow duration-200 ease-in-out"
                    style={{
                        background:
                            'linear-gradient(145deg,rgba(250,248,245,0.98) 0%,rgba(246,240,236,0.96) 58%,rgba(242,235,230,0.94) 100%)',
                        border: '1px solid rgba(174,145,157,0.24)',
                        boxShadow:
                            '0 6px 28px -10px rgba(63,33,46,0.14), 0 1px 4px -2px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.75)',
                        fontFamily: procedureAndCategoryNameFontFamily,
                    }}
                >
                    <div
                        className="absolute top-0 inset-x-0 h-[1px]"
                        style={{
                            background:
                                'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.56) 42%,rgba(119,82,98,0.42) 62%,transparent 100%)',
                        }}
                    />

                    <div className="px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
                        <span
                            className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                            style={{
                                background: 'rgba(174,145,157,0.14)',
                                border: '1px solid rgba(119,82,98,0.14)',
                            }}
                        >
                            {t('pricing.importantInfo.badge', 'Important information')}
                        </span>

                        <h3
                            className="mt-4 text-[1.1rem] font-semibold leading-tight tracking-[-0.02em] text-[#3F212E] sm:text-[1.3rem]"
                            style={{ fontFamily: procedureDisplayFontFamily }}
                        >
                            {t(
                                'pricing.importantInfo.heading',
                                'AMC pricing, organizational, and settlement terms'
                            )}
                        </h3>

                        <div className="mt-5 space-y-4 text-[14px] leading-relaxed text-[#5B3B4A] sm:text-[15px]">
                            <p>
                                {t(
                                    'pricing.importantInfo.reoperationSurcharge',
                                    'Revision surgery/reoperation after procedures performed in other hospitals or clinics is priced at the base procedure amount plus a 20-30% surcharge.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.grossPricingIncludes',
                                    'The AMC price list contains gross prices (including VAT). Procedure pricing includes full care:'
                                )}
                            </p>
                            <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                <li>
                                    {t(
                                        'pricing.importantInfo.includedCare.medical',
                                        'medical care,'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.includedCare.anesthesia',
                                        'anesthesia care,'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.includedCare.nursing',
                                        'nursing care,'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.includedCare.accommodation',
                                        'accommodation,'
                                    )}
                                </li>
                                <li>{t('pricing.importantInfo.includedCare.meals', 'meals,')}</li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.includedCare.dressings',
                                        'dressings during the required postoperative stay at AMC.'
                                    )}
                                </li>
                            </ul>

                            <p>
                                {t(
                                    'pricing.importantInfo.complexityNotice',
                                    'Prices may change depending on the complexity of the procedure.'
                                )}
                            </p>
                            <p>
                                {t(
                                    'pricing.importantInfo.extraStay',
                                    'Each additional day at AMC not required for medical reasons is charged separately: PLN 500.'
                                )}
                            </p>
                            <p>
                                {t(
                                    'pricing.importantInfo.postOpGarment',
                                    'After the procedure, patients receive one set of essential specialist medical garments.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.followUpVisits',
                                    'All postoperative visits up to and including suture removal are free of charge. A required control visit after several months (according to postoperative recommendations) is charged: PLN 150.'
                                )}
                            </p>

                            <p className="font-semibold text-[#3F212E]">
                                {t(
                                    'pricing.importantInfo.threeMonthPolicy',
                                    'AFTER 3 MONTHS FROM A SURGICAL PROCEDURE PERFORMED AT AMC ART MEDICAL CENTER, ANY MEDICAL ACTIONS PROVIDED TO THE PATIENT ARE CHARGED ACCORDING TO THE PRICE LIST.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.legalNotice',
                                    'This price list does not constitute an offer under civil law. Prices are indicative and agreed individually between the parties during consultation. Non-standard procedures are priced individually.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.paymentTerms',
                                    'Payment for the procedure can be made in cash on the day of surgery before the procedure or by bank transfer. For transfer payments, please arrive at AMC with proof of transfer.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.additionalSupplyIntro',
                                    "At the patient's request, we offer specialist medical supplies for an additional fee:"
                                )}
                            </p>
                            <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                <li>
                                    {t(
                                        'pricing.importantInfo.supplies.postOpBras',
                                        'postoperative bras'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.supplies.abdominalBelts',
                                        'abdominal belts'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.supplies.compressionGarments',
                                        'compression garments'
                                    )}
                                </li>
                                <li>
                                    {t('pricing.importantInfo.supplies.other', 'other supplies.')}
                                </li>
                            </ul>

                            <p className="font-semibold text-[#3F212E]">
                                {t(
                                    'pricing.importantInfo.apartmentCost',
                                    'AMC APARTMENT RENTAL COST: PLN 300/day (without meals).'
                                )}
                            </p>

                            <p className="font-semibold text-[#3F212E]">
                                {t('pricing.importantInfo.dearPatient', 'Dear Patient')}
                            </p>
                            <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                <li>
                                    {t(
                                        'pricing.importantInfo.depositRules.rule1',
                                        "PLEASE PAY A 10% DEPOSIT TO THE AMC ACCOUNT WITHIN 7 DAYS OF BOOKING THE PROCEDURE DATE (IN THE TRANSFER DESCRIPTION, PLEASE PROVIDE THE SURGERY DATE AND THE PATIENT'S FULL NAME),"
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.depositRules.rule2',
                                        'LACK OF CONFIRMATION IS TREATED AS CANCELLATION OF THE SURGERY, WHICH IS EQUIVALENT TO LOSS OF THE 10% DEPOSIT,'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.depositRules.rule3',
                                        'PATIENTS UNDER 18 YEARS OF AGE MUST REPORT TO AMC UNDER THE CARE OF A PARENT OR LEGAL GUARDIAN,'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'pricing.importantInfo.depositRules.rule4',
                                        'PLEASE REPORT CANCELLATION/RESIGNATION FROM A PROCEDURE URGENTLY BY PHONE AT +48 91 820 20 20'
                                    )}
                                </li>
                            </ul>

                            <p className="font-semibold text-[#3F212E]">
                                {t(
                                    'pricing.importantInfo.bankAccount',
                                    'AMC ART MEDICAL CENTER BANK ACCOUNT: 16 1090 2806 0000 0001 6094 0648'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.refundInfo',
                                    'Please note that selected medically indicated procedures in plastic, general, and reconstructive surgery, for example gigantomastia, breast reconstruction, abdominal hernia repair, or nasal septum correction, may be reimbursed by foreign health insurance funds.'
                                )}
                            </p>

                            <p>
                                {t(
                                    'pricing.importantInfo.estimateInfo',
                                    "At the patient's request, we can issue a paid preliminary cost estimate for the planned surgery, which may be used for settlement with the insurer (health fund). We do not mediate formalities with insurance companies."
                                )}
                            </p>
                        </div>
                    </div>
                </section>
            )}

            {!isLoading && totalProcedures > 0 && (
                <motion.p
                    className="mt-12 text-center text-[12px] font-medium tracking-wide"
                    style={{ color: '#977C89' }}
                    initial={animConfig.perf.disableAnimations ? { opacity: 1 } : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{
                        duration: animConfig.perf.disableAnimations ? 0 : 0.6,
                        delay: animConfig.perf.disableAnimations ? 0 : 0.3,
                    }}
                >
                    {t('pricing.disclaimer')}
                </motion.p>
            )}
        </>
    );
}

export default PriceListFootnotes;
