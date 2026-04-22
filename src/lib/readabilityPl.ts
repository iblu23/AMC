const PL_VOWELS = /[aeiouyąęóAEIOUYĄĘÓ]/g;

function countSyllables(word: string): number {
    const matches = word.match(PL_VOWELS);
    return Math.max(1, matches ? matches.length : 1);
}

function stripHtml(text: string): string {
    return text.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/gi, ' ');
}

function splitSentences(text: string): string[] {
    return text
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 2);
}

function splitWords(sentence: string): string[] {
    return sentence
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, ''))
        .filter((w) => w.length > 0);
}

export type ReadabilityGrade =
    | 'Very Easy'
    | 'Easy'
    | 'Fairly Easy'
    | 'Standard'
    | 'Fairly Difficult'
    | 'Difficult'
    | 'Very Difficult';

export interface ReadabilityResult {
    score: number;
    grade: ReadabilityGrade;
    wordCount: number;
    sentenceCount: number;
    avgSyllablesPerWord: number;
    avgWordsPerSentence: number;
}

function gradeFromScore(score: number): ReadabilityGrade {
    if (score >= 90) return 'Very Easy';
    if (score >= 80) return 'Easy';
    if (score >= 70) return 'Fairly Easy';
    if (score >= 60) return 'Standard';
    if (score >= 50) return 'Fairly Difficult';
    if (score >= 30) return 'Difficult';
    return 'Very Difficult';
}

export function scoreReadabilityPl(rawText: string): ReadabilityResult {
    const text = stripHtml(rawText ?? '');
    const sentences = splitSentences(text);
    const sentenceCount = Math.max(1, sentences.length);

    const allWords = sentences.flatMap(splitWords);
    const wordCount = Math.max(1, allWords.length);

    const totalSyllables = allWords.reduce((sum, w) => sum + countSyllables(w), 0);

    const avgWordsPerSentence = wordCount / sentenceCount;
    const avgSyllablesPerWord = totalSyllables / wordCount;

    const score = Math.max(
        0,
        Math.min(100, 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord)
    );

    return {
        score: Math.round(score * 10) / 10,
        grade: gradeFromScore(score),
        wordCount,
        sentenceCount,
        avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
        avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    };
}
