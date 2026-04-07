import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { enforceRetentionPolicies } from '../gdpr-retention-policy';
import type { RetentionPolicy } from '../gdpr-retention-policy';

function createFile(dir: string, name: string, ageDays: number): string {
    const filePath = path.join(dir, name);
    fs.writeFileSync(
        filePath,
        JSON.stringify({ trace_id: '123', email: 'test@example.com', value: 42 })
    );
    // Back-date mtime
    const mtime = new Date(Date.now() - ageDays * 24 * 60 * 60 * 1_000);
    fs.utimesSync(filePath, mtime, mtime);
    return filePath;
}

describe('enforceRetentionPolicies', () => {
    let tmpDir: string;

    beforeEach(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gdpr-test-'));
    });

    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('purges files older than the retention window', async () => {
        const file = createFile(tmpDir, 'phase8-old.logs.json', 91); // 91 days old

        const policy: RetentionPolicy = {
            dataCategory: 'integration_test_logs',
            filePattern: /phase8-.*\.logs\.json$/,
            retentionDays: 90,
            deletionStrategy: 'purge',
            enforced: true,
        };

        const [result] = await enforceRetentionPolicies(tmpDir, [policy]);

        expect(result.filesActedOn).toBe(1);
        expect(fs.existsSync(file)).toBe(false);
    });

    it('does not purge files within the retention window', async () => {
        const file = createFile(tmpDir, 'phase8-new.logs.json', 10); // 10 days old

        const policy: RetentionPolicy = {
            dataCategory: 'integration_test_logs',
            filePattern: /phase8-.*\.logs\.json$/,
            retentionDays: 90,
            deletionStrategy: 'purge',
            enforced: true,
        };

        const [result] = await enforceRetentionPolicies(tmpDir, [policy]);

        expect(result.filesActedOn).toBe(0);
        expect(fs.existsSync(file)).toBe(true);
    });

    it('anonymizes JSON files by redacting PII keys', async () => {
        const file = createFile(tmpDir, 'phase8-old.metrics.json', 200);

        const policy: RetentionPolicy = {
            dataCategory: 'performance_metrics',
            filePattern: /phase8-.*\.metrics\.json$/,
            retentionDays: 90,
            deletionStrategy: 'anonymize',
            enforced: true,
        };

        await enforceRetentionPolicies(tmpDir, [policy]);

        const cleaned = JSON.parse(fs.readFileSync(file, 'utf-8')) as Record<string, unknown>;
        expect(cleaned['email']).toBe('[REDACTED]');
        expect(cleaned['trace_id']).toBe('[REDACTED]');
        expect(cleaned['value']).toBe(42); // non-PII preserved
    });

    it('archives files to an archive/ subdirectory', async () => {
        const file = createFile(tmpDir, 'phase8-old.final_report.json', 400);

        const policy: RetentionPolicy = {
            dataCategory: 'approval_reports',
            filePattern: /phase8-.*\.final_report\.json$/,
            retentionDays: 365,
            deletionStrategy: 'archive',
            enforced: true,
        };

        await enforceRetentionPolicies(tmpDir, [policy]);

        const archived = path.join(tmpDir, 'archive', 'phase8-old.final_report.json');
        expect(fs.existsSync(file)).toBe(false);
        expect(fs.existsSync(archived)).toBe(true);
    });

    it('skips unenforced policies', async () => {
        createFile(tmpDir, 'phase8-old.logs.json', 200);

        const policy: RetentionPolicy = {
            dataCategory: 'integration_test_logs',
            filePattern: /phase8-.*\.logs\.json$/,
            retentionDays: 90,
            deletionStrategy: 'purge',
            enforced: false,
        };

        const [result] = await enforceRetentionPolicies(tmpDir, [policy]);

        expect(result.skipped).toBe(true);
        expect(result.filesActedOn).toBe(0);
    });

    it('handles a non-existent directory gracefully', async () => {
        const policy: RetentionPolicy = {
            dataCategory: 'test',
            filePattern: /.*\.json$/,
            retentionDays: 1,
            deletionStrategy: 'purge',
            enforced: true,
        };

        const [result] = await enforceRetentionPolicies('/non/existent/path', [policy]);
        expect(result.filesProcessed).toBe(0);
        expect(result.filesActedOn).toBe(0);
    });
});
