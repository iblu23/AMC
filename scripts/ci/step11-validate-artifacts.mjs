#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';

const root = process.cwd();
const base = path.join(root, 'ai-config', 'docs', 'design-system-refactor');

function readJson(relPath) {
    return JSON.parse(fs.readFileSync(path.join(base, relPath), 'utf8'));
}

const schemas = {
    StyleGuide: readJson('step-11-styleguide.schema.json'),
    HandoffDocs: readJson('step-11-handoff-docs.schema.json'),
    FigmaSyncPlan: readJson('step-11-figma-sync-plan.schema.json'),
    CollaborationCadence: readJson('step-11-collaboration-cadence.schema.json'),
};

const payload = readJson('step-11-artifacts.example.json');

const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });

const failures = [];
for (const [key, schema] of Object.entries(schemas)) {
    const validate = ajv.compile(schema);
    const ok = validate(payload[key]);
    if (!ok) {
        failures.push({ artifact: key, errors: validate.errors || [] });
    }
}

const tokens = new Set((payload.StyleGuide?.tokens || []).map((t) => t.tokenId));
for (const component of payload.StyleGuide?.components || []) {
    for (const tokenRef of component.tokenRefs || []) {
        if (!tokens.has(tokenRef)) {
            failures.push({ artifact: 'StyleGuide', errors: [{ message: `Unknown tokenRef ${tokenRef}` }] });
        }
    }
}

if (failures.length > 0) {
    console.error(JSON.stringify({ status: 'failed', failures }, null, 2));
    process.exit(1);
}

console.log(JSON.stringify({ status: 'passed', checked: Object.keys(schemas) }, null, 2));
