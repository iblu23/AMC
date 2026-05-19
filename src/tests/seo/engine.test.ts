/**
 * SEO Engine Integration Tests
 * 
 * Validates the unified SEO engine against known test cases.
 * 
 * @module tests/seo
 */

import { describe, it, expect } from 'vitest';
import { SEOEngine } from '../../domains/seo';
import type { ProcedureInput, NewsInput } from '../../domains/seo/engine/adapters';

describe('SEOEngine', () => {
  describe('Procedure Validation', () => {
    it('should validate complete procedure with high score', async () => {
      const input: ProcedureInput = {
        id: 1,
        name: 'Liposukcja',
        slug: 'liposukcja',
        description: 'Zabieg liposukcji w szczecinie. Usuwanie tłuszczu nowoczesnymi metodami.',
        seoTitle: 'Liposukcja Szczecin | Art Medical Center',
        seoDescription: 'Profesjonalna liposukcja w Szczecinie. Zabieg usuwania tłuszczu nowoczesnymi metodami. Umów konsultację.',
        seoKeywords: 'liposukcja, usuwanie tłuszczu, Szczecin, chirurgia plastyczna',
        treatment: {
          about_procedure: 'Liposukcja to zabieg chirurgiczny polegający na usuwaniu nadmiaru tkanki tłuszczowej.',
          indications: 'Nadmiar tkanki tłuszczowej, który nie poddaje się diecie i ćwiczeniom.',
          effects: 'Wymodelowana sylwetka, redukcja cellulitu, poprawa samopoczucia.',
          preparation: 'Konsultacja lekarska, badania laboratoryjne, zaprzestanie palenia.',
          aftercare: 'Stosowanie presoterapii, unikanie wysiłku fizycznego przez 2 tygodnie.',
        },
        faqModule: [
          { question: 'Czy zabieg jest bezpieczny?', answer: 'Tak, przy odpowiednim przygotowaniu i doświadczeniu lekarza.' },
          { question: 'Ile trwa rekonwalescencja?', answer: 'Zazwyczaj 1-2 tygodnie.' },
          { question: 'Czy są blizny?', answer: 'Blizny są minimalne i zazwyczaj niewidoczne.' },
        ],
        physicianIds: [1],
        imageUrl: 'https://example.com/lipo.jpg',
        imageAlt: 'Zabieg liposukcji',
      };
      
      const result = await SEOEngine.run({
        type: 'procedure',
        content: input,
      });
      
      expect(result.score).toBeGreaterThan(70);
      expect(result.canPublish).toBe(true);
      expect(result.issues.filter((i: { severity: string }) => i.severity === 'critical')).toHaveLength(0);
      expect(result.meta.profile).toBe('procedure');
    });
    
    it('should block incomplete procedure', async () => {
      const input: ProcedureInput = {
        id: 2,
        name: 'Test Procedure',
        // Missing many required fields
      };
      
      const result = await SEOEngine.run({
        type: 'procedure',
        content: input,
      });
      
      expect(result.score).toBeLessThan(50);
      expect(result.canPublish).toBe(false);
      expect(result.issues.some((i: { severity: string }) => i.severity === 'critical')).toBe(true);
    });
  });
  
  describe('Shared Validators', () => {
    it('should detect missing meta title', async () => {
      const input: NewsInput = {
        id: 1,
        title: '',
        slug: 'test',
        content: 'Some content here',
      };
      
      const result = await SEOEngine.run({
        type: 'news',
        content: input,
      });
      
      expect(result.issues.some((i: { code: string }) => i.code === 'missing_meta_title')).toBe(true);
    });
    
    it('should detect keyword stuffing', async () => {
      const content = 'lorem ipsum '.repeat(50) + ' keywords keywords keywords';
      const input: NewsInput = {
        id: 1,
        title: 'Test',
        slug: 'test',
        content,
        seoKeywords: 'keywords, stuff, test',
      };
      
      const result = await SEOEngine.run({
        type: 'news',
        content: input,
      });
      
      expect(result.issues.some((i: { code: string }) => i.code === 'keyword_stuffing')).toBe(true);
    });
  });
  
  describe('Performance', () => {
    it('should complete validation within 100ms', async () => {
      const input: ProcedureInput = {
        id: 1,
        name: 'Test',
        slug: 'test',
        description: 'Test description',
        treatment: {
          about_procedure: 'Content here',
        },
      };
      
      const start = performance.now();
      await SEOEngine.run({ type: 'procedure', content: input });
      const duration = performance.now() - start;
      
      expect(duration).toBeLessThan(100);
    });
  });
});
