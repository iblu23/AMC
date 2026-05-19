/**
 * Signal Extraction Pipeline Stage
 * 
 * Extracts all measurable signals from content for scoring.
 * 
 * @module domains/seo/engine/pipeline
 */

import type { SeoEngineInput, ExtractedSignals, ProcedureTypeData } from '../../types';
import { SignalCache } from '../../cache';
import { analyzeText, countWords, countSentences, stripHtml } from '../../utils/text';
import { calculateKeywordDensity, countKeywordOccurrences } from '../../validators/shared';

export function extractSignals(input: SeoEngineInput): ExtractedSignals {
  const text = input.content || '';
  
  // Check cache first
  const cached = SignalCache.get(text);
  if (cached) {
    SignalCache.recordHit();
    return cached;
  }
  
  SignalCache.recordMiss();
  
  // Single-pass text analysis (replaces 4+ separate scans)
  const textAnalysis = analyzeText(text);
  
  // Schema analysis
  const schemaTypes = extractSchemaTypes(input.schemaMarkup);
  const schemaErrors = validateSchemaJson(input.schemaMarkup);
  const hasSchemaAtId = checkSchemaAtId(input.schemaMarkup);
  
  // Type-specific extraction
  const typeSpecific = extractTypeSpecificSignals(input);
  
  return {
    // Length signals
    titleLength: input.metaTitle?.length || 0,
    descriptionLength: input.metaDescription?.length || 0,
    slugLength: input.slug?.length || 0,
    contentLength: text.length,
    
    // Quality signals
    wordCount: textAnalysis.wordCount,
    sentenceCount: textAnalysis.sentenceCount,
    avgSentenceLength: textAnalysis.avgSentenceLength,
    longWordRatio: textAnalysis.longWordRatio,
    keywordDensity: calculateKeywordDensity(text, input.seoKeywords),
    keywordOccurrences: countKeywordOccurrences(text, input.seoKeywords),
    
    // Structure signals
    hasH1: !!input.h1 && input.h1.length > 0,
    hasImage: input.hasImage,
    hasImageAlt: !!input.imageAlt && input.imageAlt.length > 0,
    hasCanonical: !!input.canonicalUrl,
    headingStructure: extractHeadingStructure(text),
    internalLinks: countInternalLinks(text),
    externalLinks: countExternalLinks(text),
    
    // Schema signals
    schemaTypes,
    schemaCompleteness: calculateSchemaCompleteness(
      input.schemaMarkup,
      input.expectedSchemaTypes
    ),
    schemaErrors,
    hasSchemaAtId,
    
  // Type-specific signals
    ...typeSpecific,
  };
  
  const signals: ExtractedSignals = {
    // Length signals
    titleLength: input.metaTitle?.length ?? 0,
    descriptionLength: input.metaDescription?.length ?? 0,
    slugLength: input.slug?.length ?? 0,
    contentLength: text.length,
    
    // Quality signals
    wordCount: textAnalysis.wordCount,
    sentenceCount: textAnalysis.sentenceCount,
    avgSentenceLength: textAnalysis.avgSentenceLength,
    longWordRatio: textAnalysis.longWordRatio,
    keywordDensity: calculateKeywordDensity(text, input.seoKeywords),
    keywordOccurrences: countKeywordOccurrences(text, input.seoKeywords),
    
    // Structure signals
    hasH1: !!(input.h1?.length ?? 0),
    hasImage: input.hasImage,
    hasImageAlt: !!(input.imageAlt?.length ?? 0),
    hasCanonical: !!input.canonicalUrl,
    headingStructure: extractHeadingStructure(text),
    internalLinks: countInternalLinks(text),
    externalLinks: countExternalLinks(text),
    
    // Schema signals
    schemaTypes,
    schemaCompleteness: calculateSchemaCompleteness(
      input.schemaMarkup,
      input.expectedSchemaTypes
    ),
    schemaErrors,
    hasSchemaAtId,
    
    // Type-specific signals
    ...typeSpecific,
  };
  
  // Cache for reuse
  SignalCache.set(text, signals);
  
  return signals;
}

function extractSchemaTypes(schema: unknown): string[] {
  if (!schema || typeof schema !== 'object') return [];
  
  const types: string[] = [];
  
  // Handle array of schemas
  if (Array.isArray(schema)) {
    for (const item of schema) {
      if (item && typeof item === 'object' && '@type' in item) {
        types.push(String(item['@type']));
      }
    }
  } else {
    // Single schema
    if ('@type' in schema) {
      types.push(String(schema['@type']));
    }
  }
  
  return types;
}

function validateSchemaJson(schema: unknown): string[] {
  const errors: string[] = [];
  
  if (!schema) return ['Missing schema markup'];
  if (typeof schema !== 'object') return ['Invalid schema format'];
  
  // Check for required fields
  if (!('@context' in schema) && !('@type' in schema)) {
    errors.push('Missing @context or @type');
  }
  
  if (!('@type' in schema)) {
    errors.push('Missing @type declaration');
  }
  
  return errors;
}

function checkSchemaAtId(schema: unknown): boolean {
  if (!schema || typeof schema !== 'object') return false;
  return '@id' in schema;
}

function calculateSchemaCompleteness(
  schema: unknown,
  expectedTypes?: string[]
): number {
  if (!schema || typeof schema !== 'object') return 0;
  
  const schemaObj = schema as Record<string, unknown>;
  const requiredFields = ['@type', 'name'];
  const optionalFields = ['description', 'url', '@id', 'image'];
  
  let score = 0;
  const maxScore = requiredFields.length + optionalFields.length;
  
  // Check required fields
  for (const field of requiredFields) {
    if (field in schemaObj && schemaObj[field]) score += 2;
  }
  
  // Check optional fields
  for (const field of optionalFields) {
    if (field in schemaObj && schemaObj[field]) score += 1;
  }
  
  // Check if expected types are present
  if (expectedTypes && expectedTypes.length > 0) {
    const hasExpectedType = expectedTypes.some(type => 
      extractSchemaTypes(schema).includes(type)
    );
    if (hasExpectedType) score += 2;
  }
  
  return Math.min(100, Math.round((score / (maxScore + 2)) * 100));
}

function extractHeadingStructure(text: string): ExtractedSignals['headingStructure'] {
  // Simple regex-based extraction - in production, use proper HTML parsing
  const h1Matches = text.match(/<h1[^>]*>/gi) || [];
  const h2Matches = text.match(/<h2[^>]*>/gi) || [];
  const h3Matches = text.match(/<h3[^>]*>/gi) || [];
  const h4Matches = text.match(/<h4[^>]*>/gi) || [];
  
  return {
    h1: h1Matches.length,
    h2: h2Matches.length,
    h3: h3Matches.length,
    h4: h4Matches.length,
  };
}

function countInternalLinks(text: string): number {
  // Match links that start with / or are relative
  const internalMatches = text.match(/href="(\/[^"]*|[^"]*\/[^"]*)"/gi) || [];
  return internalMatches.length;
}

function countExternalLinks(text: string): number {
  // Match links that start with http and are not the current domain
  const externalMatches = text.match(/href="https?:\/\//gi) || [];
  return externalMatches.length;
}

function extractTypeSpecificSignals(input: SeoEngineInput): Partial<ExtractedSignals> {
  const typeData = input.typeData;
  
  if (typeData.type === 'procedure') {
    const proc = typeData as ProcedureTypeData;
    return {
      hasPhysicianAssociation: (proc.physicianIds?.length || 0) > 0,
      faqCount: proc.faqModule?.length || 0,
      faqCompleteness: calculateFaqCompleteness(proc.faqModule),
    };
  }
  
  return {};
}

function calculateFaqCompleteness(
  faqModule?: Array<{ question: string; answer: string }>
): number {
  if (!faqModule || faqModule.length === 0) return 0;
  
  const minQuestions = 3;
  const idealQuestions = 5;
  
  if (faqModule.length < minQuestions) return 30;
  if (faqModule.length >= idealQuestions) return 100;
  
  return Math.round(30 + ((faqModule.length - minQuestions) / (idealQuestions - minQuestions)) * 70);
}
