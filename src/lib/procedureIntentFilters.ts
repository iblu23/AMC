export type TreatmentAreaId =
    | 'face-eyes'
    | 'nose'
    | 'lips'
    | 'breast'
    | 'body'
    | 'intimate-health'
    | 'orthopedics'
    | 'general-surgery';

export type DesiredResultId =
    | 'rejuvenation'
    | 'enhancement'
    | 'restoration'
    | 'contouring'
    | 'functional-improvement';

export interface IntentFilterOption<T extends string> {
    id: T;
    label: string;
}

export interface ProcedureIntentSource {
    category?: string | null;
    subcategory?: string | null;
    name?: string | null;
    description?: string | null;
    extra?: string[];
}

export const TREATMENT_AREA_OPTIONS: IntentFilterOption<TreatmentAreaId>[] = [
    { id: 'face-eyes', label: 'Face & Eyes' },
    { id: 'nose', label: 'Nose' },
    { id: 'lips', label: 'Lips' },
    { id: 'breast', label: 'Breast' },
    { id: 'body', label: 'Body' },
    { id: 'intimate-health', label: 'Intimate Health' },
    { id: 'orthopedics', label: 'Orthopedics' },
    { id: 'general-surgery', label: 'General Surgery' },
];

export const DESIRED_RESULT_OPTIONS: IntentFilterOption<DesiredResultId>[] = [
    { id: 'rejuvenation', label: 'Rejuvenation' },
    { id: 'enhancement', label: 'Enhancement' },
    { id: 'restoration', label: 'Restoration' },
    { id: 'contouring', label: 'Contouring' },
    { id: 'functional-improvement', label: 'Functional Improvement' },
];

const TREATMENT_AREA_KEYWORDS: Record<TreatmentAreaId, string[]> = {
    'face-eyes': [
        'face',
        'facial',
        'eyes',
        'eye',
        'eyelid',
        'blephar',
        'brow',
        'forehead',
        'twarz',
        'oko',
        'oczu',
        'powiek',
        'lifting twarzy',
        'lifting czola',
    ],
    nose: ['nose', 'nasal', 'rhinoplasty', 'septoplasty', 'septum', 'nos', 'nosa', 'oddychanie'],
    lips: ['lip', 'lips', 'usta', 'warg', 'filler', 'fillers', 'hyaluronic'],
    breast: [
        'breast',
        'implant',
        'mastopexy',
        'mammoplasty',
        'piers',
        'piersi',
        'sutk',
        'ginekomastia',
    ],
    body: [
        'body',
        'abdomen',
        'tummy',
        'liposuction',
        'liposukcja',
        'contour',
        'sylwetk',
        'brzuch',
        'ud',
        'ramion',
        'buttock',
        'poslad',
    ],
    'intimate-health': [
        'intimate',
        'gyn',
        'gynec',
        'labioplasty',
        'vagin',
        'perine',
        'seksu',
        'intym',
        'ginekolog',
        'urogenit',
    ],
    orthopedics: [
        'orthoped',
        'ortoped',
        'joint',
        'knee',
        'hip',
        'spine',
        'shoulder',
        'kolano',
        'biodro',
        'kregoslup',
        'staw',
        'kost',
    ],
    'general-surgery': [
        'general surgery',
        'chirurgia ogolna',
        'surgery',
        'chirurg',
        'hernia',
        'przepuklin',
        'append',
        'laparos',
        'blizn',
        'scar',
        'lesion',
        'zmian',
    ],
};

const DESIRED_RESULT_KEYWORDS: Record<DesiredResultId, string[]> = {
    rejuvenation: [
        'rejuvenation',
        'anti-aging',
        'anti aging',
        'revital',
        'odmlod',
        'odswiez',
        'aging',
        'zmarszcz',
        'lifting',
    ],
    enhancement: [
        'enhancement',
        'augment',
        'enlarg',
        'powieksz',
        'improve shape',
        'profil',
        'shape',
        'symmetry',
        'filler',
    ],
    restoration: [
        'restoration',
        'reconstruction',
        'reconstruct',
        'rekonstruk',
        'revision',
        'corrective',
        'odtwor',
        'repair',
        'pouraz',
    ],
    contouring: [
        'contouring',
        'contour',
        'sculpt',
        'modelowanie',
        'rzezb',
        'liposuction',
        'liposukcja',
        'body line',
    ],
    'functional-improvement': [
        'functional',
        'function',
        'breath',
        'breathing',
        'pain',
        'mobility',
        'oddychan',
        'bol',
        'ruch',
        'komfort',
        'drozn',
    ],
};

function normalizeForMatch(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function buildCorpus(source: ProcedureIntentSource): string {
    const values = [
        source.category,
        source.subcategory,
        source.name,
        source.description,
        ...(source.extra ?? []),
    ]
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .map((value) => normalizeForMatch(value));

    return values.join(' | ');
}

function matchesKeywordSet(corpus: string, keywords: string[]): boolean {
    return keywords.some((keyword) => corpus.includes(normalizeForMatch(keyword)));
}

export function matchesProcedureIntentFilters(
    source: ProcedureIntentSource,
    selectedTreatmentArea: TreatmentAreaId | null,
    selectedDesiredResult: DesiredResultId | null
): boolean {
    if (!selectedTreatmentArea && !selectedDesiredResult) return true;

    const corpus = buildCorpus(source);
    if (!corpus) return false;

    if (
        selectedTreatmentArea &&
        !matchesKeywordSet(corpus, TREATMENT_AREA_KEYWORDS[selectedTreatmentArea])
    ) {
        return false;
    }

    if (
        selectedDesiredResult &&
        !matchesKeywordSet(corpus, DESIRED_RESULT_KEYWORDS[selectedDesiredResult])
    ) {
        return false;
    }

    return true;
}
