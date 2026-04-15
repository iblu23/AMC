import type { ProcedureOrchestrationLocale } from './types';

export type Phase10UiStrings = {
    phase10Title: string;
    phase10Intro: string;
    generateAll: string;
    cancel: string;
    restoreSnapshot: string;
    saveSnapshot: string;
    prefsSuggestions: string;
    prefsConservative: string;
    prefsIncludeSchema: string;
    progressLabel: string;
    staleHint: string;
    regenerateDependents: string;
    auditLog: string;
    cmdSeo: string;
    cmdFaq: string;
    cmdSafe: string;
    suggestionListLabel: string;
    applySuggestion: string;
    announceRegeneration: string;
};

const STRINGS_EN: Phase10UiStrings = {
    phase10Title: 'Phase 10 — AI orchestration',
    phase10Intro:
        'Coordinated generation: metadata, sections, FAQs, and optional schema. Uses a snapshot for rollback.',
    generateAll: 'Generate all (orchestrated)',
    cancel: 'Cancel',
    restoreSnapshot: 'Restore snapshot',
    saveSnapshot: 'Save snapshot',
    prefsSuggestions: 'Suggestions while typing',
    prefsConservative: 'Conservative mode',
    prefsIncludeSchema: 'Include structured data (Phase 6)',
    progressLabel: 'Progress',
    staleHint: 'These fields may be out of date after your edits:',
    regenerateDependents: 'Refresh dependent fields (AI)',
    auditLog: 'Recent audit (safe metadata only)',
    cmdSeo: 'Command: focus SEO workflow',
    cmdFaq: 'Command: FAQ workflow',
    cmdSafe: 'Command: safe-language reminder',
    suggestionListLabel: 'Suggestions',
    applySuggestion: 'Apply',
    announceRegeneration: 'AI regeneration finished for dependent fields.',
};

const STRINGS_PL: Phase10UiStrings = {
    phase10Title: 'Faza 10 — orkiestracja AI',
    phase10Intro:
        'Skoordynowane generowanie: metadane, sekcje, FAQ i opcjonalny schemat. Zrzut stanu umożliwia cofnięcie zmian.',
    generateAll: 'Wygeneruj wszystko (orkiestracja)',
    cancel: 'Anuluj',
    restoreSnapshot: 'Przywróć zrzut',
    saveSnapshot: 'Zapisz zrzut',
    prefsSuggestions: 'Podpowiedzi podczas pisania',
    prefsConservative: 'Tryb ostrożny',
    prefsIncludeSchema: 'Uwzględnij dane strukturalne (Faza 6)',
    progressLabel: 'Postęp',
    staleHint: 'Te pola mogą być nieaktualne po edycji:',
    regenerateDependents: 'Odśwież zależne pola (AI)',
    auditLog: 'Ostatni audyt (tylko bezpieczne metadane)',
    cmdSeo: 'Polecenie: ścieżka SEO',
    cmdFaq: 'Polecenie: FAQ',
    cmdSafe: 'Polecenie: bezpieczny język',
    suggestionListLabel: 'Podpowiedzi',
    applySuggestion: 'Wstaw',
    announceRegeneration: 'Zakończono regenerację AI dla zależnych pól.',
};

const STRINGS_DE: Phase10UiStrings = {
    phase10Title: 'Phase 10 — KI-Orchestrierung',
    phase10Intro:
        'Koordinierte Generierung: Metadaten, Abschnitte, FAQs und optionales Schema. Snapshot ermöglicht Rollback.',
    generateAll: 'Alles generieren (orchestriert)',
    cancel: 'Abbrechen',
    restoreSnapshot: 'Snapshot wiederherstellen',
    saveSnapshot: 'Snapshot speichern',
    prefsSuggestions: 'Vorschläge beim Tippen',
    prefsConservative: 'Konservativer Modus',
    prefsIncludeSchema: 'Strukturierte Daten einbeziehen (Phase 6)',
    progressLabel: 'Fortschritt',
    staleHint: 'Diese Felder können nach Ihrer Bearbeitung veraltet sein:',
    regenerateDependents: 'Abhängige Felder aktualisieren (KI)',
    auditLog: 'Letztes Audit (nur sichere Metadaten)',
    cmdSeo: 'Befehl: SEO-Fokus',
    cmdFaq: 'Befehl: FAQ',
    cmdSafe: 'Befehl: sichere Formulierung',
    suggestionListLabel: 'Vorschläge',
    applySuggestion: 'Einfügen',
    announceRegeneration: 'KI-Aktualisierung abhängiger Felder abgeschlossen.',
};

export function phase10Strings(locale: ProcedureOrchestrationLocale): Phase10UiStrings {
    if (locale === 'pl') return STRINGS_PL;
    if (locale === 'de') return STRINGS_DE;
    return STRINGS_EN;
}
