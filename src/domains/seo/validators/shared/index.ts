/**
 * Shared Validators
 * 
 * Reusable validation logic used across all content types.
 * These validators are content-agnostic and work with the unified engine.
 * 
 * @module domains/seo/validators/shared
 */

export {
  validateTitle,
  scoreTitle,
} from './titleValidator';

export {
  validateDescription,
  scoreDescription,
} from './descriptionValidator';

export {
  validateSlug,
  scoreSlug,
  generateSlug,
  transliteratePolish,
} from './slugValidator';

export {
  validateReadability,
  scoreReadability,
  countWords,
  countSentences,
  calculateAvgSentenceLength,
  calculateLongWordRatio,
  stripHtml,
} from './readabilityValidator';

export {
  validateKeywords,
  scoreKeywords,
  calculateKeywordDensity,
  countKeywordOccurrences,
} from './keywordValidator';
