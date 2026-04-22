/**
 * Centralized SEO Configuration — Art Medical Center AMC
 *
 * Environment-driven, CMS-ready configuration for all SEO metadata.
 * All values can be overridden via VITE_ environment variables.
 */

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface ClinicAddress {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
}

export interface GeoCoordinates {
    latitude: number;
    longitude: number;
}

export interface OpeningHours {
    dayOfWeek: string | string[];
    opens: string;
    closes: string;
}

export interface DoctorProfile {
    id: string;
    name: string;
    title: string;
    slug: string;
    medicalSpecialty: string[];
    description: string;
    education?: string;
    affiliations?: string[];
    yearsOfExperience?: number;
    medicalLicense?: string;
    image?: string;
    externalUrl?: string;
    /** Languages spoken by the doctor - critical for medical-travel SEO */
    languages?: string[];
}

export interface ProcedureDefinition {
    id: string;
    slug: string;
    name: string;
    nameEn: string;
    category: ProcedureCategory;
    subcategory?: string;
    description: string;
    bodyLocation?: string;
    preparation?: string;
    followUp?: string;
    risks?: string[];
    expectedResults?: string;
    keywords: string[];
    image?: string;
    faqs?: { question: string; answer: string }[];
}

export type ProcedureCategory =
    | 'chirurgia-plastyczna-cialo'
    | 'chirurgia-plastyczna-piersi'
    | 'chirurgia-plastyczna-twarz'
    | 'ginekologia-estetyczna'
    | 'medycyna-estetyczna-iniekcje'
    | 'medycyna-estetyczna-zabiegi'
    | 'laryngologia'
    | 'ortopedia'
    | 'chirurgia-ogolna';

export interface SocialLink {
    platform: string;
    url: string;
}

export interface SEOConfig {
    siteUrl: string;
    siteName: string;
    siteNameShort: string;
    defaultTitle: string;
    defaultDescription: string;
    defaultImage: string;
    locale: string;
    localeAlternates: string[];
    themeColor: string;
    clinic: {
        name: string;
        legalName: string;
        email: string;
        phone: string;
        phoneFormatted: string;
        phone2?: string;
        phone2Formatted?: string;
        address: ClinicAddress;
        geo: GeoCoordinates;
        openingHours: OpeningHours[];
        priceRange: string;
        mapUrl: string;
        logo: string;
        image: string;
        foundingDate: string;
        socialLinks: SocialLink[];
        paymentAccepted: string[];
        currenciesAccepted: string[];
        medicalSpecialties: string[];
    };
    verification: {
        google?: string;
    };
}

// ─── Locale Mapping ─────────────────────────────────────────────────────────────

export const LOCALE_MAP: Record<string, { locale: string; hreflang: string; name: string }> = {
    pl: { locale: 'pl_PL', hreflang: 'pl', name: 'Polski' },
    en: { locale: 'en_US', hreflang: 'en', name: 'English' },
    de: { locale: 'de_DE', hreflang: 'de', name: 'Deutsch' },
};

export const SUPPORTED_LANGUAGES = Object.keys(LOCALE_MAP);
export const DEFAULT_LANGUAGE = 'pl';

function normalizeSiteUrl(url: string): string {
    return url.replace(/\/$/, '');
}

const primarySiteUrl = normalizeSiteUrl(
    (typeof process !== 'undefined' &&
        (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL)) ||
        'https://artmedicalcenter.com'
);

const polishSiteUrl = normalizeSiteUrl(
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SITE_URL_PL) || primarySiteUrl
);

const germanSiteUrl = normalizeSiteUrl(
    (typeof process !== 'undefined' &&
        (process.env.NEXT_PUBLIC_SITE_URL_DE || process.env.NEXT_PUBLIC_DE_SITE_URL)) ||
        primarySiteUrl
);

const euSiteUrl = normalizeSiteUrl(
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SITE_URL_EU) || primarySiteUrl
);

/**
 * Maps each locale to its preferred TLD.
 *
 * When ccTLDs are configured via environment variables the mapping becomes:
 *   pl → artmedicalcenter.pl
 *   en → artmedicalcenter.eu  (or .com as fallback)
 *   de → artmedicalcenter.de
 *
 * Without ccTLD env vars, everything collapses to the primary .com domain.
 */
export const LOCALE_SITE_URLS: Record<string, string> = {
    pl: polishSiteUrl,
    en: euSiteUrl,
    de: germanSiteUrl,
};

/**
 * The x-default URL used for hreflang when no locale matches.
 * Points to the .com (primary) domain regardless of ccTLD config.
 */
export const X_DEFAULT_SITE_URL: string = primarySiteUrl;

/**
 * All unique domain origins used across TLDs — useful for
 * robots.txt, CORS, and CSP allowlists.
 */
export const ALL_SITE_ORIGINS: string[] = [
    ...new Set([primarySiteUrl, polishSiteUrl, germanSiteUrl, euSiteUrl]),
];

export function getSiteUrlForLocale(locale: string): string {
    return LOCALE_SITE_URLS[locale] || LOCALE_SITE_URLS[DEFAULT_LANGUAGE];
}

// ─── Route Label Map (for breadcrumbs) ──────────────────────────────────────────

export const ROUTE_LABELS: Record<string, Record<string, string>> = {
    pl: {
        '/': 'Strona główna',
        '/nasze-centrum': 'Nasze Centrum',
        '/zespol': 'Zespół',
        '/zabiegi': 'Zabiegi',
        '/dla-pacjentow': 'Dla Pacjentów',
        '/cennik': 'Cennik',
        '/aktualnosci': 'Aktualności',
        '/galeria': 'Galeria',
        '/kontakt': 'Kontakt',
        '/rezerwacja': 'Rezerwacja',
        '/konsultacja': 'Konsultacje',
    },
    en: {
        '/': 'Home',
        '/nasze-centrum': 'Our Center',
        '/zespol': 'Team',
        '/zabiegi': 'Procedures',
        '/dla-pacjentow': 'For Patients',
        '/cennik': 'Pricing',
        '/aktualnosci': 'News',
        '/galeria': 'Gallery',
        '/kontakt': 'Contact',
        '/rezerwacja': 'Booking',
        '/konsultacja': 'Consultation',
    },
    de: {
        '/': 'Startseite',
        '/nasze-centrum': 'Unser Zentrum',
        '/zespol': 'Team',
        '/zabiegi': 'Eingriffe',
        '/dla-pacjentow': 'Für Patienten',
        '/cennik': 'Preise',
        '/aktualnosci': 'Neuigkeiten',
        '/galeria': 'Galerie',
        '/kontakt': 'Kontakt',
        '/rezerwacja': 'Buchung',
        '/konsultacja': 'Beratung',
    },
};

// ─── Doctor Profiles ────────────────────────────────────────────────────────────

export const DOCTORS: DoctorProfile[] = [
    {
        id: 'artur-sliwinski',
        name: 'dr n. med. Artur Śliwiński',
        title: 'M.D. Ph.D.',
        slug: 'dr-artur-sliwinski',
        medicalSpecialty: [
            'Plastic Surgery',
            'Reconstructive Surgery',
            'Aesthetic Surgery',
            'General Surgery',
        ],
        description:
            'Specialist in Plastic, Reconstructive and Aesthetic Surgery. Specialist in General Surgery. Head of the Plastic Surgery Department at the 109th Military Hospital in Szczecin (2010–2012). Plastic and reconstructive surgery consultant at Western Pomeranian Oncology Centre in Szczecin. Owner of AMC Art Medical Center since 2013.',
        education: 'Medical Doctorate (Ph.D.) in Plastic Surgery',
        affiliations: [
            '109th Military Hospital Szczecin',
            'Western Pomeranian Oncology Centre',
            'Art Medical Center AMC',
        ],
        yearsOfExperience: 15,
        image: '/images/team/artur-sliwinski.jpg',
    },
    {
        id: 'aneta-wasser',
        name: 'mgr Aneta Wasser',
        title: 'Vice President',
        slug: 'aneta-wasser',
        medicalSpecialty: ['Surgical Nursing'],
        description:
            'Vice President of Art Medical Center. Specialist in surgical nursing, head of the nursing team, and AMC team coordinator.',
        image: '/images/team/aneta-wasser.jpg',
    },
    {
        id: 'kaja-kaczynska',
        name: 'lek. med. Kaja Kaczyńska',
        title: 'M.D.',
        slug: 'dr-kaja-kaczynska',
        medicalSpecialty: ['Plastic Surgery'],
        description: 'Specialist in Plastic Surgery.',
        image: '/images/team/kaja-kaczynska.jpg',
    },
    {
        id: 'piotr-krajewski',
        name: 'dr n. med. Piotr Krajewski',
        title: 'M.D. Ph.D.',
        slug: 'dr-piotr-krajewski',
        medicalSpecialty: ['Oncological Surgery'],
        description: 'Specialist in Oncological Surgery.',
        image: '/images/team/piotr-krajewski.jpg',
    },
    {
        id: 'maciej-karaczun',
        name: 'dr n. med. Maciej Karaczun',
        title: 'M.D. Ph.D.',
        slug: 'dr-maciej-karaczun',
        medicalSpecialty: ['Orthopedics', 'Traumatology'],
        description: 'Specialist in Orthopedics and Traumatology.',
        image: '/images/team/maciej-karaczun.jpg',
    },
    {
        id: 'piotr-wieczorek',
        name: 'lek. med. Piotr Wieczorek',
        title: 'M.D.',
        slug: 'dr-piotr-wieczorek',
        medicalSpecialty: ['Orthopedics', 'Traumatology of the Musculoskeletal System'],
        description: 'Specialist in Orthopedics and Traumatology of the Musculoskeletal System.',
        image: '/images/team/piotr-wieczorek.jpg',
    },
    {
        id: 'dorota-grodecka',
        name: 'dr n. med. Dorota Gródecka',
        title: 'M.D. Ph.D.',
        slug: 'dr-dorota-grodecka',
        medicalSpecialty: ['Gynecology', 'Obstetrics'],
        description: 'Specialist in Gynecology and Obstetrics.',
        externalUrl: 'https://www.tuwima.pl',
        image: '/images/team/dorota-grodecka.jpg',
    },
    {
        id: 'karol-bielasik',
        name: 'dr n. med. Karol Bielasik',
        title: 'M.D. Ph.D.',
        slug: 'dr-karol-bielasik',
        medicalSpecialty: ['Gynecology', 'Obstetrics', 'Perinatology'],
        description: 'Specialist in Gynecology and Obstetrics. Specialist in Perinatology.',
        externalUrl: 'https://www.drbielasik.pl',
        image: '/images/team/karol-bielasik.jpg',
    },
    {
        id: 'zdzislaw-malyszka',
        name: 'lek. med. Zdzisław Małyszka',
        title: 'M.D.',
        slug: 'dr-zdzislaw-malyszka',
        medicalSpecialty: ['Anesthesiology'],
        description: 'Specialist in Anesthesiology.',
        image: '/images/team/zdzislaw-malyszka.jpg',
    },
    {
        id: 'barbara-murawska',
        name: 'Barbara Murawska',
        title: 'Surgical Nursing Specialist',
        slug: 'barbara-murawska',
        medicalSpecialty: ['Surgical Nursing'],
        description: 'Specialist in surgical nursing, ward nurse and head of the nursing team.',
        image: '/images/team/barbara-murawska.jpg',
    },
    {
        id: 'marta-majchrzak',
        name: 'Marta Majchrzak',
        title: 'Certified Physiotherapist',
        slug: 'marta-majchrzak',
        medicalSpecialty: ['Physiotherapy'],
        description: 'Certified physiotherapist.',
        image: '/images/team/marta-majchrzak.jpg',
    },
];

// ─── Procedure Definitions ──────────────────────────────────────────────────────

export const PROCEDURES: ProcedureDefinition[] = [
    // Body
    {
        id: 'abdominoplastyka',
        slug: 'abdominoplastyka',
        name: 'Abdominoplastyka',
        nameEn: 'Abdominoplasty (Tummy Tuck)',
        category: 'chirurgia-plastyczna-cialo',
        subcategory: 'Ciało',
        bodyLocation: 'Abdomen',
        description:
            'Surgical procedure to remove excess skin and fat from the abdomen and tighten the abdominal muscles.',
        keywords: [
            'abdominoplasty',
            'tummy tuck',
            'abdominoplastyka',
            'plastic surgery abdomen',
            'brzuch',
        ],
        faqs: [
            {
                question: 'How long does abdominoplasty recovery take?',
                answer: 'Full recovery typically takes 4–6 weeks, with most patients returning to light activities within 2–3 weeks.',
            },
            {
                question: 'Is abdominoplasty painful?',
                answer: 'The procedure is performed under general anesthesia. Post-operative discomfort is managed with prescribed pain medication.',
            },
        ],
    },
    {
        id: 'brazilian-butt-lift',
        slug: 'brazilian-butt-lift',
        name: 'Brazilian Butt Lift',
        nameEn: 'Brazilian Butt Lift (BBL)',
        category: 'chirurgia-plastyczna-cialo',
        subcategory: 'Ciało',
        bodyLocation: 'Buttocks',
        description:
            "Fat transfer procedure to enhance the shape and size of the buttocks using the patient's own fat.",
        keywords: ['brazilian butt lift', 'BBL', 'fat transfer buttocks', 'powiększanie pośladków'],
        faqs: [
            {
                question: 'How long do BBL results last?',
                answer: 'Results are long-lasting, with most of the transferred fat surviving permanently after the initial healing period of 3–6 months.',
            },
        ],
    },
    {
        id: 'liposukcja',
        slug: 'liposukcja',
        name: 'Liposukcja',
        nameEn: 'Liposuction',
        category: 'chirurgia-plastyczna-cialo',
        subcategory: 'Ciało',
        bodyLocation: 'Various body areas',
        description:
            'Minimally invasive procedure to remove stubborn fat deposits from targeted areas of the body.',
        keywords: ['liposuction', 'liposukcja', 'fat removal', 'body contouring', 'odtłuszczanie'],
        faqs: [
            {
                question: 'How much fat can be removed with liposuction?',
                answer: "Typically 2–5 liters of fat can be safely removed in a single session, depending on the patient's health and body composition.",
            },
        ],
    },
    {
        id: 'mommy-makeover',
        slug: 'mommy-makeover',
        name: 'Mommy Makeover',
        nameEn: 'Mommy Makeover',
        category: 'chirurgia-plastyczna-cialo',
        subcategory: 'Ciało',
        bodyLocation: 'Abdomen, Breasts',
        description:
            'Combination of procedures to restore pre-pregnancy body shape, typically including breast and abdominal surgery.',
        keywords: [
            'mommy makeover',
            'post-pregnancy surgery',
            'body restoration',
            'operacja po ciąży',
        ],
        faqs: [
            {
                question: 'What procedures are included in a Mommy Makeover?',
                answer: 'Typically includes abdominoplasty, breast lift or augmentation, and often liposuction. The combination is customized to each patient.',
            },
        ],
    },
    // Breasts
    {
        id: 'ginekomastia',
        slug: 'ginekomastia',
        name: 'Ginekomastia',
        nameEn: 'Gynecomastia Surgery',
        category: 'chirurgia-plastyczna-piersi',
        subcategory: 'Piersi',
        bodyLocation: 'Male breast',
        description: 'Surgical treatment for enlarged male breast tissue (gynecomastia).',
        keywords: [
            'gynecomastia',
            'male breast reduction',
            'ginekomastia',
            'redukcja piersi męskich',
        ],
    },
    {
        id: 'lifting-piersi',
        slug: 'lifting-piersi',
        name: 'Lifting piersi',
        nameEn: 'Breast Lift (Mastopexy)',
        category: 'chirurgia-plastyczna-piersi',
        subcategory: 'Piersi',
        bodyLocation: 'Breasts',
        description:
            'Surgical procedure to lift and reshape sagging breasts for a more youthful contour.',
        keywords: ['breast lift', 'mastopexy', 'lifting piersi', 'podniesienie piersi'],
    },
    {
        id: 'powiekszanie-piersi',
        slug: 'powiekszanie-piersi',
        name: 'Powiększanie piersi',
        nameEn: 'Breast Augmentation',
        category: 'chirurgia-plastyczna-piersi',
        subcategory: 'Piersi',
        bodyLocation: 'Breasts',
        description:
            'Breast enhancement surgery using implants or fat transfer to increase breast size and improve shape.',
        keywords: [
            'breast augmentation',
            'breast implants',
            'powiększanie piersi',
            'implanty piersi',
            'breast augmentation Europe',
            'breast augmentation Poland',
        ],
        faqs: [
            {
                question: 'What types of breast implants are available?',
                answer: 'We offer silicone gel and saline implants in various shapes (round and anatomical) and profiles. Dr. Śliwiński will recommend the best option during your consultation.',
            },
            {
                question: 'How long do breast implants last?',
                answer: 'Modern breast implants typically last 10–20 years, though they may last longer. Regular check-ups are recommended.',
            },
        ],
    },
    {
        id: 'redukcja-piersi',
        slug: 'redukcja-piersi',
        name: 'Redukcja piersi',
        nameEn: 'Breast Reduction',
        category: 'chirurgia-plastyczna-piersi',
        subcategory: 'Piersi',
        bodyLocation: 'Breasts',
        description:
            'Surgical procedure to reduce breast size and alleviate associated physical discomfort.',
        keywords: ['breast reduction', 'redukcja piersi', 'zmniejszenie piersi'],
    },
    // Face
    {
        id: 'blefaroplastyka',
        slug: 'blefaroplastyka',
        name: 'Blefaroplastyka',
        nameEn: 'Blepharoplasty (Eyelid Surgery)',
        category: 'chirurgia-plastyczna-twarz',
        subcategory: 'Twarz',
        bodyLocation: 'Eyelids',
        description:
            'Surgical correction of drooping eyelids by removing excess skin, muscle, and fat.',
        keywords: ['blepharoplasty', 'eyelid surgery', 'blefaroplastyka', 'plastyka powiek'],
    },
    {
        id: 'lifting-twarzy',
        slug: 'lifting-twarzy',
        name: 'Lifting twarzy',
        nameEn: 'Facelift (Rhytidectomy)',
        category: 'chirurgia-plastyczna-twarz',
        subcategory: 'Twarz',
        bodyLocation: 'Face',
        description:
            'Comprehensive facial rejuvenation surgery to reduce sagging, wrinkles, and other signs of aging.',
        keywords: ['facelift', 'face lift', 'rhytidectomy', 'lifting twarzy', 'odmładzanie twarzy'],
    },
    {
        id: 'lipofilling-twarzy',
        slug: 'lipofilling-twarzy',
        name: 'Lipofilling twarzy',
        nameEn: 'Facial Fat Transfer (Lipofilling)',
        category: 'chirurgia-plastyczna-twarz',
        subcategory: 'Twarz',
        bodyLocation: 'Face',
        description:
            "Natural facial rejuvenation using the patient's own fat to restore volume and smooth wrinkles.",
        keywords: [
            'lipofilling',
            'facial fat transfer',
            'lipofilling twarzy',
            'przeszczep tłuszczu twarz',
        ],
    },
    {
        id: 'otoplastyka',
        slug: 'otoplastyka',
        name: 'Otoplastyka',
        nameEn: 'Otoplasty (Ear Surgery)',
        category: 'chirurgia-plastyczna-twarz',
        subcategory: 'Twarz',
        bodyLocation: 'Ears',
        description: 'Surgical correction of protruding or misshapen ears.',
        keywords: ['otoplasty', 'ear surgery', 'ear pinning', 'otoplastyka', 'korekcja uszu'],
    },
    {
        id: 'rhinoplastyka',
        slug: 'rhinoplastyka',
        name: 'Rhinoplastyka',
        nameEn: 'Rhinoplasty (Nose Surgery)',
        category: 'chirurgia-plastyczna-twarz',
        subcategory: 'Twarz',
        bodyLocation: 'Nose',
        description:
            'Surgical reshaping of the nose to improve appearance and/or breathing function. Performed by board-certified plastic surgeon Dr. Artur Śliwiński.',
        keywords: [
            'rhinoplasty',
            'nose job',
            'nose surgery',
            'rhinoplastyka',
            'plastyka nosa',
            'rhinoplasty Europe',
            'rhinoplasty Poland',
            'rhinoplasty Szczecin',
        ],
        faqs: [
            {
                question: 'How long does rhinoplasty take?',
                answer: 'The procedure typically takes 1.5–3 hours depending on complexity. It is performed under general anesthesia.',
            },
            {
                question: 'What is the recovery time for rhinoplasty?',
                answer: 'Initial swelling subsides within 2–3 weeks. The nasal cast is removed after 7–10 days. Final results are visible after 6–12 months.',
            },
            {
                question: 'Can rhinoplasty improve breathing?',
                answer: 'Yes, functional rhinoplasty can correct a deviated septum and other structural issues to improve nasal breathing.',
            },
        ],
    },
    // Aesthetic Medicine — Injections
    {
        id: 'botox',
        slug: 'botox',
        name: 'Botox',
        nameEn: 'Botox Injections',
        category: 'medycyna-estetyczna-iniekcje',
        subcategory: 'Iniekcje',
        bodyLocation: 'Face',
        description:
            'Botulinum toxin injections to reduce dynamic wrinkles and fine lines for a refreshed appearance.',
        keywords: ['botox', 'botulinum toxin', 'wrinkle treatment', 'botox Szczecin'],
    },
    {
        id: 'kwas-hialuronowy',
        slug: 'kwas-hialuronowy',
        name: 'Kwas hialuronowy',
        nameEn: 'Hyaluronic Acid Filler',
        category: 'medycyna-estetyczna-iniekcje',
        subcategory: 'Iniekcje',
        bodyLocation: 'Face',
        description:
            'Dermal filler injections using hyaluronic acid to restore volume, contour features, and smooth wrinkles.',
        keywords: ['hyaluronic acid', 'dermal filler', 'kwas hialuronowy', 'wypełniacze'],
    },
    {
        id: 'nici-liftingujace',
        slug: 'nici-liftingujace',
        name: 'Nici liftingujące',
        nameEn: 'Thread Lift',
        category: 'medycyna-estetyczna-iniekcje',
        subcategory: 'Iniekcje',
        bodyLocation: 'Face',
        description:
            'Minimally invasive procedure using absorbable threads to lift and tighten sagging skin.',
        keywords: ['thread lift', 'PDO threads', 'nici liftingujące', 'lifting nitkowy'],
    },
    {
        id: 'osocze-prp',
        slug: 'osocze-prp',
        name: 'Osocze bogatopłytkowe PRP',
        nameEn: 'Platelet-Rich Plasma (PRP)',
        category: 'medycyna-estetyczna-iniekcje',
        subcategory: 'Iniekcje',
        bodyLocation: 'Face, Scalp',
        description:
            "Regenerative treatment using the patient's own platelet-rich plasma to rejuvenate skin and stimulate hair growth.",
        keywords: ['PRP', 'platelet rich plasma', 'osocze bogatopłytkowe', 'wampirzy lifting'],
    },
    // Aesthetic Medicine — Skin treatments
    {
        id: 'hifu',
        slug: 'hifu',
        name: 'HIFU',
        nameEn: 'HIFU (High-Intensity Focused Ultrasound)',
        category: 'medycyna-estetyczna-zabiegi',
        subcategory: 'Zabiegi na skórę',
        bodyLocation: 'Face, Neck',
        description:
            'Non-invasive skin tightening using high-intensity focused ultrasound to stimulate collagen production.',
        keywords: ['HIFU', 'ultrasound skin tightening', 'non-surgical facelift'],
    },
    {
        id: 'laser-frakcyjny',
        slug: 'laser-frakcyjny',
        name: 'Laser frakcyjny',
        nameEn: 'Fractional Laser',
        category: 'medycyna-estetyczna-zabiegi',
        subcategory: 'Zabiegi na skórę',
        bodyLocation: 'Face, Body',
        description:
            'Fractional laser resurfacing to improve skin texture, reduce scars, and stimulate collagen renewal.',
        keywords: [
            'fractional laser',
            'laser resurfacing',
            'laser frakcyjny',
            'odnowa skóry laserem',
        ],
    },
    {
        id: 'mezoterapia-iglowa',
        slug: 'mezoterapia-iglowa',
        name: 'Mezoterapia igłowa',
        nameEn: 'Microneedling Mesotherapy',
        category: 'medycyna-estetyczna-zabiegi',
        subcategory: 'Zabiegi na skórę',
        bodyLocation: 'Face, Neck, Décolletage',
        description:
            'Intradermal injection of customized cocktails of vitamins, minerals, and hyaluronic acid for skin rejuvenation.',
        keywords: ['mesotherapy', 'microneedling', 'mezoterapia igłowa', 'odmładzanie skóry'],
    },
    {
        id: 'peeling-chemiczny',
        slug: 'peeling-chemiczny',
        name: 'Peeling chemiczny',
        nameEn: 'Chemical Peel',
        category: 'medycyna-estetyczna-zabiegi',
        subcategory: 'Zabiegi na skórę',
        bodyLocation: 'Face',
        description:
            'Medical-grade chemical peel to exfoliate and renew the skin surface, treating pigmentation, acne scars, and fine lines.',
        keywords: ['chemical peel', 'peeling chemiczny', 'eksfoliacja', 'odnowa skóry'],
    },
];

// ─── Main Configuration ─────────────────────────────────────────────────────────

export const SEO_CONFIG: SEOConfig = {
    siteUrl: getSiteUrlForLocale(DEFAULT_LANGUAGE),
    siteName:
        (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SITE_NAME) ||
        'Art Medical Center',
    siteNameShort: 'AMC',
    defaultTitle: 'Art Medical Center AMC – Plastic Surgery & Aesthetic Medicine Szczecin',
    defaultDescription:
        'Board-certified plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Rhinoplasty, breast augmentation, liposuction, and more. International patients welcome.',
    defaultImage: `${getSiteUrlForLocale(DEFAULT_LANGUAGE)}/og-logo-card.png`,
    locale: 'pl_PL',
    localeAlternates: ['en_US', 'de_DE'],
    themeColor: '#6f4d7c',
    clinic: {
        name: 'ART MEDICAL CENTER AMC',
        legalName: 'Art Medical Center AMC',
        email: 'amc@artmedicalcenter.com',
        phone: '+48918202020',
        phoneFormatted: '+48 91 820 20 20',
        phone2: '+48797702401',
        phone2Formatted: '+48 797 702 401',
        address: {
            streetAddress: 'Mariana Langiewicza 28/U1',
            addressLocality: 'Szczecin',
            addressRegion: 'Zachodniopomorskie',
            postalCode: '70-263',
            addressCountry: 'PL',
        },
        geo: {
            latitude: 53.42266851384889,
            longitude: 14.540602253328005,
        },
        openingHours: [
            {
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                opens: '10:00',
                closes: '17:00',
            },
        ],
        priceRange: '$$',
        mapUrl: 'https://maps.app.goo.gl/V5FgDxJNRsyiVxZk8',
        logo: `${getSiteUrlForLocale(DEFAULT_LANGUAGE)}/icon-512x512.png`,
        image: `${getSiteUrlForLocale(DEFAULT_LANGUAGE)}/icon-512x512.png`,
        foundingDate: '2013',
        socialLinks: [
            { platform: 'Facebook', url: 'https://www.facebook.com/AmcArtMedicalCenter' },
            { platform: 'Instagram', url: 'https://www.instagram.com/amcartmedicalcenter' },
        ],
        paymentAccepted: ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer'],
        currenciesAccepted: ['PLN', 'EUR'],
        medicalSpecialties: [
            'Plastic Surgery',
            'Reconstructive Surgery',
            'Aesthetic Medicine',
            'General Surgery',
            'Gynecology',
            'Laryngology',
            'Orthopedics',
            'Anesthesiology',
        ],
    },
    verification: {
        google:
            (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION) ||
            undefined,
    },
};

// ─── Helpers ────────────────────────────────────────────────────────────────────

/** Build a fully qualified URL from a path */
export function buildCanonicalUrl(path: string, locale: string = DEFAULT_LANGUAGE): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${getSiteUrlForLocale(locale)}${cleanPath}`;
}

/** Build an absolute image URL */
export function buildImageUrl(path: string): string {
    if (path.startsWith('http')) return path;
    return `${SEO_CONFIG.siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Get a procedure by slug */
export function getProcedureBySlug(slug: string): ProcedureDefinition | undefined {
    return PROCEDURES.find((p) => p.slug === slug);
}

/** Get a doctor by slug */
export function getDoctorBySlug(slug: string): DoctorProfile | undefined {
    return DOCTORS.find((d) => d.slug === slug);
}

/** Get all procedures in a category */
export function getProceduresByCategory(category: ProcedureCategory): ProcedureDefinition[] {
    return PROCEDURES.filter((p) => p.category === category);
}
