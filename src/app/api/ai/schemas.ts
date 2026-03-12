export type FieldSpec = { type: 'string' | 'number'; description: string };
export type FormSchema = {
    fields: Record<string, FieldSpec>;
    example: Record<string, string | number>;
};

export const FORM_SCHEMAS: Record<string, FormSchema> = {
    staff: {
        fields: {
            name: { type: 'string', description: 'Full name (first and last)' },
            title: { type: 'string', description: 'Professional title' },
            specialization: { type: 'string', description: 'Medical specialization' },
            specialties: {
                type: 'string',
                description: 'List of specialties separated by commas',
            },
            top_skills: { type: 'string', description: 'Top skills summary' },
            achievements: {
                type: 'string',
                description: 'List of achievements separated by commas',
            },
            patient_style: { type: 'string', description: 'How patients describe the doctor' },
            groups_clubs: {
                type: 'string',
                description: 'Professional groups and clubs separated by commas',
            },
            best_procedures: {
                type: 'string',
                description: 'Best procedures separated by commas',
            },
            total_surgeries: { type: 'number', description: 'Total number of surgeries' },
            happy_patients_percent: {
                type: 'number',
                description: 'Happy patient rate in percent (0-100)',
            },
            bio: { type: 'string', description: 'Professional biography (2-3 sentences)' },
            email: { type: 'string', description: 'Email address if mentioned' },
            phone: { type: 'string', description: 'Phone number if mentioned' },
        },
        example: {
            name: 'dr n. med. Artur Śliwiński',
            title: 'Specjalista chirurgii plastycznej',
            specialization: 'Chirurgia plastyczna, rekonstrukcyjna i estetyczna',
            specialties: 'rhinoplasty, liposuction',
            top_skills: 'precision surgery, natural outcomes',
            achievements: '500+ surgeries, international speaker',
            patient_style: 'calm, caring',
            groups_clubs: 'PTChP',
            best_procedures: 'rhinoplasty, facelifts',
            total_surgeries: 2000,
            happy_patients_percent: 98,
            bio: 'Doświadczony chirurg plastyczny z ponad 15-letnim doświadczeniem...',
            email: '',
            phone: '',
        },
    },
    procedure: {
        fields: {
            name: { type: 'string', description: 'Procedure name' },
            category: { type: 'string', description: 'Procedure category' },
            subcategory: { type: 'string', description: 'Procedure subcategory' },
            description: { type: 'string', description: 'Detailed description' },
            detailed_description: {
                type: 'string',
                description: 'Long-form procedure details shown in procedure modal',
            },
            requirements: { type: 'string', description: 'Pre-procedure requirements' },
            preparations: {
                type: 'string',
                description: 'Preparations required before the procedure',
            },
            contraindications: {
                type: 'string',
                description: 'Contraindications for the procedure',
            },
            adverse_events: {
                type: 'string',
                description: 'Possible adverse events and side effects',
            },
            duration_minutes: { type: 'number', description: 'Estimated duration in minutes' },
            price: { type: 'number', description: 'Price in PLN if mentioned' },
            price_text: { type: 'string', description: 'Price text (e.g., od 5000 zł)' },
        },
        example: {
            name: 'Plastyka powiek (Blepharoplastyka)',
            category: 'Chirurgia Plastyczna',
            subcategory: 'Twarz',
            description: 'Zabieg chirurgiczny mający na celu korektę opadających powiek...',
            detailed_description:
                'Zabieg wykonywany w znieczuleniu miejscowym lub ogólnym. Obejmuje usunięcie nadmiaru skóry i modelowanie tkanek...',
            requirements: 'Konsultacja wstępna, badania krwi',
            preparations: 'Odstawienie leków przeciwkrzepliwych po konsultacji z lekarzem.',
            contraindications: 'Aktywne infekcje, nieuregulowane choroby przewlekłe.',
            adverse_events: 'Obrzęk, zasinienie, przejściowy dyskomfort, rzadko infekcja.',
            duration_minutes: 90,
            price: 0,
            price_text: 'do ustalenia indywidualnie',
        },
    },
    news: {
        fields: {
            title: { type: 'string', description: 'Article title' },
            excerpt: { type: 'string', description: 'Short excerpt (1-2 sentences)' },
            content: { type: 'string', description: 'Full article content' },
        },
        example: {
            title: 'Nowe techniki w chirurgii plastycznej twarzy',
            excerpt: 'Poznaj najnowsze metody odmładzania twarzy stosowane w AMC.',
            content: 'Art Medical Center wprowadza innowacyjne techniki...',
        },
    },
    service: {
        fields: {
            name: { type: 'string', description: 'Service name' },
            description: { type: 'string', description: 'Service description' },
            category: { type: 'string', description: 'Service category' },
            duration_minutes: { type: 'number', description: 'Duration in minutes' },
            price: { type: 'number', description: 'Price in PLN' },
        },
        example: {
            name: 'Konsultacja chirurgiczna',
            description: 'Indywidualna konsultacja z chirurgiem plastycznym...',
            category: 'Konsultacje',
            duration_minutes: 30,
            price: 0,
        },
    },
    price_management: {
        fields: {
            name: { type: 'string', description: 'Price list entry name' },
            category: { type: 'string', description: 'Price list category' },
            subcategory: { type: 'string', description: 'Price list subcategory' },
            subcategory_candidates: {
                type: 'string',
                description:
                    'Comma-separated subcategory suggestions based on the input, e.g. Twarz, Konsultacje, Rekonstrukcja',
            },
            description: { type: 'string', description: 'Price list row description' },
            duration_minutes: { type: 'number', description: 'Estimated duration in minutes' },
            price: { type: 'number', description: 'Base price in PLN' },
            price_text: {
                type: 'string',
                description: 'Display price text, e.g. od 3900 zł lub 39.000 zł + klej tkankowy',
            },
            section_blueprint_json: {
                type: 'string',
                description:
                    'JSON array describing detailed pricing sections and items. Example: [{"name":"Znieczulenie","selectionMode":"single","components":[{"name":"Ogólne","amountPln":1200,"type":"anesthesia"}]}]',
            },
        },
        example: {
            name: 'Konsultacja premium',
            category: 'Konsultacje',
            subcategory: 'Chirurgia plastyczna',
            subcategory_candidates: 'Konsultacje, Chirurgia plastyczna, Twarz',
            description: 'Indywidualna konsultacja specjalistyczna z planem leczenia.',
            duration_minutes: 45,
            price: 450,
            price_text: '450 zł',
            section_blueprint_json:
                '[{"name":"Opcje dodatkowe","selectionMode":"multiple","components":[{"name":"Klej tkankowy","amountPln":600,"type":"addon"}]},{"name":"Znieczulenie","selectionMode":"single","components":[{"name":"Znieczulenie ogólne","amountPln":1500,"type":"anesthesia"}]}]',
        },
    },
    patient_content: {
        fields: {
            title: { type: 'string', description: 'Title of the patient content item (in Polish)' },
            summary: {
                type: 'string',
                description: 'Short summary for card display (1-2 sentences, in Polish)',
            },
            content: {
                type: 'string',
                description:
                    'Full detailed content in HTML or Markdown (in Polish). Include practical medical guidance.',
            },
            category: {
                type: 'string',
                description: 'Category: before-visit, post-op, stay, finance, or general',
            },
            icon_key: {
                type: 'string',
                description:
                    'Lucide icon name, e.g. ClipboardList, Bed, Coffee, CreditCard, FileText, Heart',
            },
        },
        example: {
            title: 'Przygotowanie do zabiegu',
            summary:
                'Dowiedz się jak przygotować się do planowanego zabiegu chirurgicznego w naszej klinice.',
            content:
                '## Przed zabiegiem\n\nNależy odstawić leki przeciwkrzepliwe minimum 7 dni przed zabiegiem. Wykonaj zlecone badania krwi nie później niż 3 dni przed planowaną datą zabiegu.\n\n## Dzień zabiegu\n\nProszę przyjść na czczo. Zabierz ze sobą wygodne, luźne ubranie.',
            category: 'before-visit',
            icon_key: 'ClipboardList',
        },
    },
};
