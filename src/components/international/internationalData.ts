/**
 * International Patient Pages — Shared Data & Types
 *
 * Centralized data for the international medical tourism pillar page
 * and geo-targeted satellite pages. All pricing, logistics, and
 * procedural data used by the AI Concierge and page sections.
 *
 * Geographic targeting (cities, countries, regions) is managed via
 * the admin Local SEO page (locations table). See /admin/local-seo.
 */
import { SEO_CONFIG } from '@/features/seo/services/seoConfig';

export interface ProcedureRecoveryInfo {
    name: string;
    nameEn: string;
    priceRangePLN: [number, number];
    priceRangeEUR: [number, number];
    priceRangeGBP: [number, number];
    priceRangeUSD: [number, number];
    recoveryDays: number;
    stayRecommendedDays: number;
    healingPhases: { phase: string; duration: string; description: string }[];
}

export interface FAQItem {
    question: string;
    answer: string;
}

export const CLINIC_INFO = {
    name: SEO_CONFIG.clinic.name,
    address: `${SEO_CONFIG.clinic.address.addressLocality}, ${SEO_CONFIG.clinic.address.addressCountry}`,
    airport: 'Szczecin-Goleniów Airport (SZZ)',
    airportDistanceKm: 45,
    airportTransferMinutes: 40,
    alternateAirport: 'Berlin Brandenburg Airport (BER)',
    alternateAirportDistanceKm: 160,
    alternateAirportTransferMinutes: 120,
    languages: ['Polish', 'German', 'English'],
    founder: 'dr n. med. Artur Śliwiński',
    founderTitle: 'Specialist in Plastic, Reconstructive and Aesthetic Surgery',
    founderExperience: 30,
    certifications: [
        'EU Medical Standards Compliant',
        'Board-Certified Plastic Surgeons',
        'ISO-Certified Operating Theatres',
        'National Health Fund (NFZ) Accredited',
    ],
};

export const PROCEDURES: ProcedureRecoveryInfo[] = [
    {
        name: 'Rhinoplasty',
        nameEn: 'Rhinoplasty (Nose Surgery)',
        priceRangePLN: [12000, 22000],
        priceRangeEUR: [2700, 5000],
        priceRangeGBP: [2300, 4300],
        priceRangeUSD: [2900, 5400],
        recoveryDays: 14,
        stayRecommendedDays: 7,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–3',
                description: 'Nasal splint in place, rest and elevation required',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 4–7',
                description: 'Splint removal, mild swelling, light activity permitted',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 2–4',
                description: 'Gradual return to daily activities, bruising fades',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 3–12',
                description: 'Final shape emerges as residual swelling resolves',
            },
        ],
    },
    {
        name: 'Breast Augmentation',
        nameEn: 'Breast Augmentation',
        priceRangePLN: [16000, 28000],
        priceRangeEUR: [3600, 6400],
        priceRangeGBP: [3100, 5500],
        priceRangeUSD: [3900, 6800],
        recoveryDays: 14,
        stayRecommendedDays: 5,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–2',
                description: 'Compression garment, limited arm movement',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 3–7',
                description: 'Light walking encouraged, support bra required',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 2–6',
                description: 'Gradual resumption of normal activities',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 3–6',
                description: 'Implants settle into final position',
            },
        ],
    },
    {
        name: 'Abdominoplasty',
        nameEn: 'Abdominoplasty (Tummy Tuck)',
        priceRangePLN: [14000, 26000],
        priceRangeEUR: [3200, 5900],
        priceRangeGBP: [2700, 5100],
        priceRangeUSD: [3400, 6300],
        recoveryDays: 21,
        stayRecommendedDays: 10,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–3',
                description: 'Drain management, compression garment, bed rest',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 4–10',
                description: 'Gentle walking, limited bending',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 3–6',
                description: 'Gradual increase in activity',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 3–6',
                description: 'Scar maturation, final result emerges',
            },
        ],
    },
    {
        name: 'Facelift',
        nameEn: 'Facelift (Rhytidectomy)',
        priceRangePLN: [18000, 35000],
        priceRangeEUR: [4100, 8000],
        priceRangeGBP: [3500, 6800],
        priceRangeUSD: [4400, 8500],
        recoveryDays: 14,
        stayRecommendedDays: 7,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–3',
                description: 'Head elevation, compression bandaging',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 4–7',
                description: 'Suture removal, mild bruising subsides',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 2–4',
                description: 'Return to social activities',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 3–6',
                description: 'Scars fade, final rejuvenated appearance',
            },
        ],
    },
    {
        name: 'Blepharoplasty',
        nameEn: 'Blepharoplasty (Eyelid Surgery)',
        priceRangePLN: [6000, 12000],
        priceRangeEUR: [1400, 2700],
        priceRangeGBP: [1200, 2300],
        priceRangeUSD: [1500, 2900],
        recoveryDays: 10,
        stayRecommendedDays: 4,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–2',
                description: 'Cold compresses, eye drops prescribed',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 3–5',
                description: 'Suture removal, mild swelling',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 2–3',
                description: 'Bruising resolves, makeup permitted',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 1–3',
                description: 'Scars become virtually invisible',
            },
        ],
    },
    {
        name: 'Liposuction',
        nameEn: 'Liposuction',
        priceRangePLN: [8000, 18000],
        priceRangeEUR: [1800, 4100],
        priceRangeGBP: [1500, 3500],
        priceRangeUSD: [1900, 4400],
        recoveryDays: 14,
        stayRecommendedDays: 5,
        healingPhases: [
            {
                phase: 'Immediate Post-Op',
                duration: 'Days 1–3',
                description: 'Compression garment mandatory, controlled drainage',
            },
            {
                phase: 'Early Recovery',
                duration: 'Days 4–7',
                description: 'Light walking, compression continues',
            },
            {
                phase: 'Progressive Healing',
                duration: 'Weeks 2–6',
                description: 'Swelling gradually subsides',
            },
            {
                phase: 'Full Recovery',
                duration: 'Months 3–6',
                description: 'Final body contour becomes visible',
            },
        ],
    },
];

export const TRAVEL_LOGISTICS = {
    szczecin: {
        fromBerlin: { distance: '150 km', drive: '1.5 hours', train: '2 hours' },
        fromGoleniow: { distance: '45 km', drive: '40 minutes' },
        visaFreeEU: true,
        currency: 'PLN (Polish Złoty)',
        timeZone: 'CET (UTC+1)',
    },
    flights: {
        goleniow: [
            {
                route: 'London Stansted → Szczecin (SZZ)',
                airlines: ['Ryanair'],
                frequency: 'Seasonal',
                duration: '2h 15m',
            },
            {
                route: 'Dublin → Szczecin (SZZ)',
                airlines: ['Ryanair'],
                frequency: 'Seasonal',
                duration: '2h 45m',
            },
        ],
        berlin: [
            {
                route: 'London → Berlin (BER)',
                airlines: ['Ryanair', 'easyJet', 'British Airways'],
                frequency: 'Daily',
                duration: '1h 50m',
            },
            {
                route: 'New York (JFK) → Berlin (BER)',
                airlines: ['United', 'Lufthansa'],
                frequency: 'Daily',
                duration: '8h 30m',
            },
            {
                route: 'Frankfurt → Berlin (BER)',
                airlines: ['Lufthansa'],
                frequency: 'Multiple daily',
                duration: '1h 10m',
            },
            {
                route: 'Munich → Berlin (BER)',
                airlines: ['Lufthansa', 'easyJet'],
                frequency: 'Multiple daily',
                duration: '1h 15m',
            },
        ],
    },
    accommodation: {
        premiumRecoverySuites: {
            description:
                'Private recovery suites with 24/7 nursing care, premium amenities, and post-operative monitoring',
            pricePerNightEUR: [80, 200],
        },
        partnerHotels: [
            { name: 'Radisson Blu Szczecin', stars: 4, distanceKm: 2 },
            { name: 'Hotel Campanile Szczecin', stars: 3, distanceKm: 3 },
        ],
        companionAccommodation: {
            description:
                'Adjacent rooms or suites for companions and caregivers with full hotel amenities',
            averagePricePerNightEUR: [50, 120],
        },
    },
    bestSeasons: [
        {
            months: 'March–May',
            label: 'Spring',
            reason: 'Mild weather ideal for recovery, lower tourism season',
        },
        {
            months: 'September–November',
            label: 'Autumn',
            reason: 'Comfortable temperatures, excellent availability',
        },
    ],
} as const;

export const PACKING_CHECKLIST = {
    essentials: [
        'Valid passport and/or EU ID card',
        'Medical records and consultation documentation',
        "Prescription medications with doctor's note",
        'Travel insurance documentation',
        'Loose, comfortable clothing (button-front tops recommended)',
    ],
    postSurgical: [
        'Compression garments (if advised pre-op)',
        'Silicone scar treatment strips',
        'Travel pillow for neck/head support',
        'Slip-on shoes (avoid bending)',
        'Front-opening bras (breast procedures)',
    ],
    comfort: [
        'Entertainment (tablet, books, headphones)',
        'Healthy snacks for recovery',
        'Straw for drinking (facial procedures)',
        'Lip balm and moisturizer',
        'Sunglasses (post-facial procedures)',
    ],
    companion: [
        'Valid identification documents',
        'Emergency contact information',
        'Medication management guide from surgeon',
        'Local transport apps (Uber/Bolt work in Szczecin)',
        'Currency exchange or international debit card',
    ],
} as const;

export const PILLAR_FAQS: FAQItem[] = [
    {
        question: 'Is plastic surgery in Poland safe and up to EU medical standards?',
        answer: 'Yes. Poland is a full EU member state, and all medical facilities comply with EU healthcare directives. Art Medical Center operates with ISO-certified operating theatres, board-certified plastic surgeons, and follows identical safety protocols as clinics in Germany, the UK, and other Western European countries.',
    },
    {
        question: 'How much can I save on plastic surgery in Poland compared to Western Europe?',
        answer: 'Patients typically save 50–70% compared to equivalent procedures in Germany, the UK, or the USA, while receiving the same quality of care. For example, rhinoplasty at AMC ranges from €2,700–€5,000 compared to €8,000–€15,000 in Germany or the UK.',
    },
    {
        question: 'What languages does the clinic staff speak?',
        answer: 'Our team is fluent in Polish, German, and English. All consultations, medical documentation, and post-operative care instructions are available in these three languages to ensure clear communication throughout your journey.',
    },
    {
        question: 'How do I get to Szczecin from Berlin, London, or other cities?',
        answer: 'Szczecin is exceptionally accessible. From Berlin, it is just 150 km (1.5 hours by car or 2 hours by train). Szczecin-Goleniów Airport (SZZ) has seasonal flights from the UK. Alternatively, fly to Berlin Brandenburg Airport (BER) and take a comfortable 2-hour transfer to Szczecin.',
    },
    {
        question: 'Do I need a visa to travel to Poland for surgery?',
        answer: 'EU/EEA citizens do not need a visa — simply bring a valid ID card or passport. Citizens of the UK, USA, Canada, and many other countries can enter Poland visa-free for up to 90 days within a 180-day period under the Schengen Agreement.',
    },
    {
        question: 'What is the recommended length of stay for international patients?',
        answer: 'This depends on your procedure. For minimally invasive procedures like blepharoplasty, 4–5 days is sufficient. For major surgeries like abdominoplasty, we recommend 10–14 days. Your surgeon will provide a personalized timeline during your online consultation.',
    },
    {
        question: 'Can I have an online consultation before travelling?',
        answer: 'Absolutely. We offer comprehensive video consultations in Polish, German, and English. During this consultation, your surgeon will evaluate your goals, explain the procedure, provide a detailed cost estimate, and help you plan your travel timeline.',
    },
    {
        question: 'What post-operative care and accommodation options are available?',
        answer: 'We offer premium recovery suites with 24/7 nursing care, or can arrange stays at partner hotels near the clinic. Companion accommodation is available for caregivers. All post-operative check-ups and follow-up care are included in your treatment plan.',
    },
    {
        question: 'How are follow-up appointments handled for international patients?',
        answer: 'Your initial post-operative check-ups are conducted in person before you travel home. Subsequent follow-ups can be conducted via secure video consultation. We also coordinate with your local physician to ensure continuity of care.',
    },
    {
        question: 'What qualifications does the lead surgeon have?',
        answer: 'Dr. Artur Śliwiński holds an M.D. Ph.D. in Plastic Surgery, with over 30 years of experience. He is a board-certified specialist in Plastic, Reconstructive and Aesthetic Surgery as well as General Surgery. He previously headed the Plastic Surgery Department at the 109th Military Hospital in Szczecin.',
    },
];

export const GERMANY_FAQS: FAQItem[] = [
    {
        question: 'Wie weit ist es von Berlin nach Szczecin?',
        answer: 'Szczecin liegt nur 150 km von Berlin entfernt — das sind 1,5 Stunden mit dem Auto oder 2 Stunden mit dem Zug. Wir bieten auch einen komfortablen Transferservice vom Berliner Flughafen BER direkt zur Klinik an.',
    },
    {
        question: 'Sprechen die Ärzte und das Personal Deutsch?',
        answer: 'Ja, unser gesamtes Team spricht fließend Deutsch. Alle Konsultationen, medizinischen Unterlagen und Nachsorgeanweisungen sind auf Deutsch verfügbar.',
    },
    {
        question:
            'Wie viel kann ich bei einer plastischen Operation in Polen im Vergleich zu Deutschland sparen?',
        answer: 'Deutsche Patienten sparen in der Regel 50–70% im Vergleich zu gleichwertigen Eingriffen in Deutschland, bei gleicher medizinischer Qualität und EU-Standards.',
    },
    {
        question: 'Benötige ich als EU-Bürger ein Visum?',
        answer: 'Nein. Als EU-Bürger benötigen Sie kein Visum und können sich mit Ihrem Personalausweis oder Reisepass frei bewegen.',
    },
    {
        question: 'Werden die Kosten von der deutschen Krankenversicherung erstattet?',
        answer: 'In einigen Fällen können die Kosten für medizinisch notwendige Eingriffe von der deutschen Krankenkasse teilweise erstattet werden. Wir stellen alle erforderlichen Unterlagen und Rechnungen nach deutschem Standard aus.',
    },
];

export const UK_FAQS: FAQItem[] = [
    {
        question: 'How do I travel from the UK to Szczecin?',
        answer: 'You can fly seasonally from London Stansted to Szczecin-Goleniów Airport (SZZ) with Ryanair. Year-round, fly to Berlin Brandenburg (BER) and take a comfortable 2-hour transfer. Many patients find the Berlin route to be the most convenient option.',
    },
    {
        question: 'Do I need a visa to travel to Poland from the UK?',
        answer: 'No. UK citizens can travel to Poland visa-free for up to 90 days within a 180-day period under the Schengen Agreement. You only need a valid passport.',
    },
    {
        question: 'How much cheaper is plastic surgery in Poland compared to the UK?',
        answer: 'You can expect to save 50–70% compared to Harley Street or private clinic prices in the UK. A rhinoplasty that costs £8,000–£12,000 in London is available from £2,300–£4,300 at AMC, with identical EU-standard care.',
    },
    {
        question: 'Will my consultation and aftercare be in English?',
        answer: 'Yes. Our medical team is fluent in English. All consultations, surgical plans, discharge instructions, and follow-up appointments are conducted in English.',
    },
    {
        question: 'Can I use my NHS referral or private insurance?',
        answer: 'While NHS does not typically cover elective cosmetic surgery abroad, some private health insurance policies include international treatment. We provide all necessary documentation for insurance claims.',
    },
];

export const USA_FAQS: FAQItem[] = [
    {
        question: 'How do I get to Szczecin from the United States?',
        answer: 'The most common route is to fly to Berlin Brandenburg Airport (BER) with direct flights from JFK, Newark, or via connecting flights from other US cities. From Berlin, Szczecin is a comfortable 2-hour drive or train ride. We arrange airport transfers for all patients.',
    },
    {
        question: 'How much can I save compared to US plastic surgery prices?',
        answer: 'American patients typically save 60–75% compared to US prices. A rhinoplasty costing $8,000–$15,000 in the US is available from $2,900–$5,400 at AMC, including all pre-operative consultations and post-operative care.',
    },
    {
        question: 'Do I need a visa to travel to Poland?',
        answer: 'No. US citizens can enter Poland visa-free for up to 90 days under the US-Schengen visa waiver. You only need a valid US passport.',
    },
    {
        question: 'Are the medical standards comparable to the US?',
        answer: 'Absolutely. Poland follows EU medical directives which are equivalent to or exceed many US standards. Our surgeons are board-certified, our facilities are ISO-accredited, and we use the same implants and surgical techniques as leading US clinics.',
    },
    {
        question: 'Can I combine my surgery trip with sightseeing?',
        answer: 'Many patients extend their stay to explore Szczecin, nearby Baltic coast beaches, or take a day trip to Berlin. We help plan your itinerary to balance recovery with leisure activities appropriate for your post-operative stage.',
    },
];

export type CountryCode = 'de' | 'gb' | 'us';

export const COUNTRY_CONFIG: Record<
    CountryCode,
    {
        name: string;
        currency: string;
        currencySymbol: string;
        priceKey: keyof Pick<
            ProcedureRecoveryInfo,
            'priceRangeEUR' | 'priceRangeGBP' | 'priceRangeUSD'
        >;
        flagEmoji: string;
        savingsRange: string;
        faqs: FAQItem[];
    }
> = {
    de: {
        name: 'Germany',
        currency: 'EUR',
        currencySymbol: '€',
        priceKey: 'priceRangeEUR',
        flagEmoji: '🇩🇪',
        savingsRange: '50–70%',
        faqs: GERMANY_FAQS,
    },
    gb: {
        name: 'United Kingdom',
        currency: 'GBP',
        currencySymbol: '£',
        priceKey: 'priceRangeGBP',
        flagEmoji: '🇬🇧',
        savingsRange: '50–70%',
        faqs: UK_FAQS,
    },
    us: {
        name: 'United States',
        currency: 'USD',
        currencySymbol: '$',
        priceKey: 'priceRangeUSD',
        flagEmoji: '🇺🇸',
        savingsRange: '60–75%',
        faqs: USA_FAQS,
    },
};
