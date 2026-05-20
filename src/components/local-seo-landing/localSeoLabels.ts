export type LocalSeoLocale = 'pl' | 'en' | 'de';

export function normalizeLocalSeoLocale(locale: string): LocalSeoLocale {
    if (locale === 'en' || locale === 'de') {
        return locale;
    }
    return 'pl';
}

const LABELS: Record<
    LocalSeoLocale,
    {
        home: string;
        procedures: string;
        blog: string;
        staff: string;
        locations: string;
        consultation: string;
        bookOnline: string;
        medicalDisclaimerTitle: string;
        medicalDisclaimerBody: string;
        localFaq: string;
        forPatientsFrom: string;
        distanceFromClinic: string;
        parking: string;
        transport: string;
        accommodation: string;
    }
> = {
    pl: {
        home: 'Strona główna',
        procedures: 'Zabiegi',
        blog: 'Aktualności',
        staff: 'Zespół',
        locations: 'Lokalizacje',
        consultation: 'Umów konsultację',
        bookOnline: 'Rezerwuj online',
        medicalDisclaimerTitle: 'Zastrzeżenie medyczne',
        medicalDisclaimerBody:
            'Informacje na tej stronie mają charakter edukacyjny i nie stanowią porady medycznej. Wyniki leczenia mogą się różnić w zależności od indywidualnych predyspozycji pacjenta. Wszystkie zabiegi wiążą się z ryzykiem omawianym podczas konsultacji.',
        localFaq: 'Często zadawane pytania',
        forPatientsFrom: 'Informacje dla pacjentów z',
        distanceFromClinic: 'km od kliniki',
        parking: 'Parking',
        transport: 'Dojazd',
        accommodation: 'Nocleg',
    },
    en: {
        home: 'Home',
        procedures: 'Procedures',
        blog: 'News',
        staff: 'Team',
        locations: 'Locations',
        consultation: 'Book a consultation',
        bookOnline: 'Book online',
        medicalDisclaimerTitle: 'Medical disclaimer',
        medicalDisclaimerBody:
            'Information on this page is educational and does not constitute medical advice. Treatment outcomes vary by individual. All procedures carry risks discussed during consultation.',
        localFaq: 'Frequently asked questions',
        forPatientsFrom: 'Information for patients from',
        distanceFromClinic: 'km from the clinic',
        parking: 'Parking',
        transport: 'Getting here',
        accommodation: 'Accommodation',
    },
    de: {
        home: 'Startseite',
        procedures: 'Behandlungen',
        blog: 'Aktuelles',
        staff: 'Team',
        locations: 'Standorte',
        consultation: 'Beratung vereinbaren',
        bookOnline: 'Online buchen',
        medicalDisclaimerTitle: 'Medizinischer Hinweis',
        medicalDisclaimerBody:
            'Die Inhalte dieser Seite dienen der Information und ersetzen keine ärztliche Beratung. Behandlungsergebnisse sind individuell unterschiedlich. Alle Eingriffe bergen Risiken, die in der Konsultation besprochen werden.',
        localFaq: 'Häufig gestellte Fragen',
        forPatientsFrom: 'Informationen für Patienten aus',
        distanceFromClinic: 'km von der Klinik',
        parking: 'Parken',
        transport: 'Anreise',
        accommodation: 'Übernachtung',
    },
};

export function getLocalSeoLabels(locale: string) {
    return LABELS[normalizeLocalSeoLocale(locale)];
}
