import { describe, expect, it } from 'vitest';
import { buildSystemPrompt } from '../promptBuilder';
import type { ChatbotConfig } from '../types';

const baseConfig: ChatbotConfig = {
    enabled: true,
};

describe('buildSystemPrompt', () => {
    it('includes assistant and chatbot persona sections', () => {
        const prompt = buildSystemPrompt({
            mode: 'chat',
            config: baseConfig,
            targetLanguage: null,
            clinicContext: '',
        });

        expect(prompt).toContain('[AI ASSISTANT INSTRUCTIONS]');
        expect(prompt).toContain('[CHATBOT PERSONA & RULES]');
        expect(prompt).toContain('[AMC KNOWLEDGE SOURCE PRIORITY]');
        expect(prompt).toContain(
            'Never mention, compare, recommend, or quote doctors outside AMC.'
        );
        expect(prompt).toContain('dr n. med. Artur Śliwiński first');
        expect(prompt).toContain('[AMC RESPONSE PRESENTATION]');
        expect(prompt).toContain('Use subtle emoji sparingly for readability');
        expect(prompt).toContain('Leave a blank line between distinct ideas or sections');
    });

    it('appends admin language rule when targetLanguage is set', () => {
        const prompt = buildSystemPrompt({
            mode: 'chat',
            config: baseConfig,
            targetLanguage: 'English',
            clinicContext: '',
        });

        expect(prompt).toContain('[ADMIN DASHBOARD LANGUAGE RULE]');
        expect(prompt).toContain('Always respond in English');
    });

    it('does not include admin language rule when targetLanguage is null', () => {
        const prompt = buildSystemPrompt({
            mode: 'chat',
            config: baseConfig,
            targetLanguage: null,
            clinicContext: '',
        });

        expect(prompt).not.toContain('[ADMIN DASHBOARD LANGUAGE RULE]');
    });

    it('includes news_draft suffix for news_draft mode', () => {
        const prompt = buildSystemPrompt({
            mode: 'news_draft',
            config: baseConfig,
            targetLanguage: 'Polish',
            clinicContext: '',
        });

        expect(prompt).toContain('senior medical copywriter for AMC');
        expect(prompt).toContain('Language: Polish');
        expect(prompt).not.toContain('[AMC RESPONSE PRESENTATION]');
    });

    it('includes article_enhance suffix for article_enhance mode', () => {
        const prompt = buildSystemPrompt({
            mode: 'article_enhance',
            config: baseConfig,
            targetLanguage: null,
            clinicContext: '',
        });

        expect(prompt).toContain('SEO content optimizer and enhancer');
    });

    it('appends clinic context when provided', () => {
        const prompt = buildSystemPrompt({
            mode: 'chat',
            config: baseConfig,
            targetLanguage: null,
            clinicContext: 'TEAM:\n- Dr. Smith: Surgeon',
        });

        expect(prompt).toContain('CLINIC CONTEXT:');
        expect(prompt).toContain('Dr. Smith: Surgeon');
    });

    it('uses custom system prompt from config', () => {
        const config: ChatbotConfig = {
            enabled: true,
            systemPrompt: 'Custom persona prompt',
            assistantSystemPrompt: 'Custom assistant prompt',
        };

        const prompt = buildSystemPrompt({
            mode: 'chat',
            config,
            targetLanguage: null,
            clinicContext: '',
        });

        expect(prompt).toContain('Custom persona prompt');
        expect(prompt).toContain('Custom assistant prompt');
    });
});
