import { afterEach, describe, expect, it } from 'vitest';
import { resolveModelForProvider, getHuggingFaceKeys } from '../providerClient';
import type { ChatbotConfig } from '../types';

describe('resolveModelForProvider', () => {
    it('returns default model when rawModel is empty', () => {
        expect(resolveModelForProvider('huggingface', '')).toBe('Qwen/Qwen2.5-72B-Instruct');
        expect(resolveModelForProvider('huggingface', null)).toBe('Qwen/Qwen2.5-72B-Instruct');
        expect(resolveModelForProvider('huggingface', undefined)).toBe('Qwen/Qwen2.5-72B-Instruct');
    });

    it('replaces deprecated Mistral model with default', () => {
        expect(resolveModelForProvider('huggingface', 'mistralai/Mistral-7B-Instruct-v0.3')).toBe(
            'Qwen/Qwen2.5-72B-Instruct'
        );
    });

    it('returns default when huggingface model has no org prefix', () => {
        expect(resolveModelForProvider('huggingface', 'some-model-without-slash')).toBe(
            'Qwen/Qwen2.5-72B-Instruct'
        );
    });

    it('accepts valid org/model format', () => {
        expect(resolveModelForProvider('huggingface', 'meta-llama/Llama-3-70B-Instruct')).toBe(
            'meta-llama/Llama-3-70B-Instruct'
        );
    });
});

describe('getHuggingFaceKeys', () => {
    const originalEnv = process.env;

    afterEach(() => {
        process.env = { ...originalEnv };
    });

    it('extracts keys from config array', () => {
        const config: ChatbotConfig = {
            huggingfaceApiKeys: ['key1', 'key2'],
        };
        const keys = getHuggingFaceKeys(config);
        expect(keys).toContain('key1');
        expect(keys).toContain('key2');
    });

    it('extracts single config key', () => {
        const config: ChatbotConfig = {
            huggingfaceApiKey: 'single-key',
        };
        const keys = getHuggingFaceKeys(config);
        expect(keys).toContain('single-key');
    });

    it('extracts keys from environment', () => {
        process.env.HF_TOKEN = 'env-key';
        const config: ChatbotConfig = {};
        const keys = getHuggingFaceKeys(config);
        expect(keys).toContain('env-key');
    });

    it('deduplicates keys across sources', () => {
        const config: ChatbotConfig = {
            huggingfaceApiKeys: ['dup-key'],
            huggingfaceApiKey: 'dup-key',
        };
        const keys = getHuggingFaceKeys(config);
        expect(keys.filter((k) => k === 'dup-key')).toHaveLength(1);
    });

    it('returns empty array when no keys are configured', () => {
        delete process.env.HF_TOKEN;
        delete process.env.HF_TOKENS;
        delete process.env.HUGGINGFACE_API_KEY;
        delete process.env.HUGGINGFACE_API_KEYS;
        const config: ChatbotConfig = {};
        expect(getHuggingFaceKeys(config)).toEqual([]);
    });
});
