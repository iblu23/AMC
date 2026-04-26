#!/usr/bin/env node
/**
 * Validates ai-config/docs/procedures/phase12-integration-readiness.example.json
 * against phase12-integration-readiness.schema.json (CI gate for Phase 12 contracts).
 */
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';

const root = process.cwd();
const base = path.join(root, 'ai-config', 'docs', 'procedures');

function readJson(relPath) {
    return JSON.parse(fs.readFileSync(path.join(base, relPath), 'utf8'));
}

const schema = readJson('phase12-integration-readiness.schema.json');
const example = readJson('phase12-integration-readiness.example.json');

const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const validate = ajv.compile(schema);
const ok = validate(example);

if (!ok) {
    console.error(JSON.stringify({ status: 'failed', errors: validate.errors || [] }, null, 2));
    process.exit(1);
}

console.log(JSON.stringify({ status: 'passed', artifact: 'ProcedurePhase12Integration' }, null, 2));
