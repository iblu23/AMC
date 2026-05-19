/**
 * Optimized Text Processing
 * 
 * Single-pass text analysis replacing multiple regex scans.
 * 
 * @module domains/seo/utils
 * @version 3.0.0
 */

export interface TextAnalysis {
  wordCount: number;
  sentenceCount: number;
  longWordCount: number;
  avgWordLength: number;
  longWordRatio: number;
  avgSentenceLength: number;
}

/**
 * Single-pass text analysis
 * Replaces 4+ separate regex scans with one pass
 */
export function analyzeText(text: string): TextAnalysis {
  const analysis: TextAnalysis = {
    wordCount: 0,
    sentenceCount: 0,
    longWordCount: 0,
    avgWordLength: 0,
    longWordRatio: 0,
    avgSentenceLength: 0,
  };
  
  if (!text || text.length === 0) {
    return analysis;
  }
  
  let wordLengthSum = 0;
  let lastChar = '';
  let currentWordLength = 0;
  let inWord = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const isWordChar = /\w/.test(char);
    
    if (isWordChar) {
      if (!inWord) {
        inWord = true;
        currentWordLength = 1;
      } else {
        currentWordLength++;
      }
    } else {
      if (inWord) {
        // End of word
        analysis.wordCount++;
        wordLengthSum += currentWordLength;
        
        if (currentWordLength > 6) {
          analysis.longWordCount++;
        }
        
        inWord = false;
      }
      
      // Check for sentence end
      if (/[.!?]/.test(char) && lastChar && /\w/.test(lastChar)) {
        analysis.sentenceCount++;
      }
    }
    
    lastChar = char;
  }
  
  // Handle final word
  if (inWord) {
    analysis.wordCount++;
    wordLengthSum += currentWordLength;
    
    if (currentWordLength > 6) {
      analysis.longWordCount++;
    }
  }
  
  // Calculate derived metrics
  if (analysis.wordCount > 0) {
    analysis.avgWordLength = wordLengthSum / analysis.wordCount;
    analysis.longWordRatio = analysis.longWordCount / analysis.wordCount;
  }
  
  if (analysis.sentenceCount > 0) {
    analysis.avgSentenceLength = analysis.wordCount / analysis.sentenceCount;
  }
  
  return analysis;
}

/**
 * Fast word count (simpler than full analysis)
 */
export function countWords(text: string): number {
  if (!text) return 0;
  
  let count = 0;
  let inWord = false;
  
  for (let i = 0; i < text.length; i++) {
    const isWordChar = /\w/.test(text[i]);
    
    if (isWordChar && !inWord) {
      count++;
      inWord = true;
    } else if (!isWordChar) {
      inWord = false;
    }
  }
  
  return count;
}

/**
 * Fast sentence count
 */
export function countSentences(text: string): number {
  if (!text) return 0;
  
  let count = 0;
  let lastWasWord = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (/[.!?]/.test(char) && lastWasWord) {
      count++;
    }
    
    lastWasWord = /\w/.test(char);
  }
  
  return count;
}

/**
 * Strip HTML tags
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
