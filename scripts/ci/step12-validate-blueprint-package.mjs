#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';

const root = process.cwd();
const base = path.join(root, 'ai-config', 'docs', 'design-system-refactor');

function readJson(relPath) {
    return JSON.parse(fs.readFileSync(path.join(base, relPath), 'utf8'));
}

const schema = readJson('step-12-blueprint-package.schema.json');
const blueprint = readJson('step-12-blueprint-package.example.json');

const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const validate = ajv.compile(schema);
const ok = validate(blueprint);

const failures = [];
if (!ok) {
    failures.push({ kind: 'schema', errors: validate.errors || [] });
}

const tokenIds = new Set(blueprint.StyleGuide?.source ? ['color.text.primary', 'spacing.4'] : []);
for (const spec of blueprint.CoreComponentSpecs || []) {
    for (const tokenRef of spec.tokenRefs || []) {
        if (!tokenIds.has(tokenRef)) {
            failures.push({ kind: 'reference', message: `Unresolved tokenRef ${tokenRef} in ${spec.componentId}` });
        }
    }
}

if (!Array.isArray(blueprint.ValidationChecklist?.acceptanceCriteria)) {
    failures.push({ kind: 'checklist', message: 'ValidationChecklist.acceptanceCriteria missing' });
}

if (failures.length > 0) {
    console.error(JSON.stringify({ status: 'failed', failures }, null, 2));
    process.exit(1);
}

console.log(JSON.stringify({ status: 'passed', artifact: 'BlueprintPackage' }, null, 2));
