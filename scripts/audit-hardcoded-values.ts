#!/usr/bin/env tsx
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, relative, join, extname } from 'node:path';

interface Finding {
  category: string;
  pattern: string;
  file: string;
  line: number;
  column: number;
  context: string;
  value?: string;
  extractionTarget: string;
}

interface AuditSummary {
  generatedAt: string;
  baselineTag: string;
  baselineCommit: string;
  totalFiles: number;
  totalFindings: number;
  byCategory: Record<string, number>;
  byExtractionTarget: Record<string, number>;
  findings: Finding[];
}

const ROOT = resolve(import.meta.dirname, '..');
const EXCLUDED_DIRS = [
  'node_modules',
  '.git',
  '.next',
  '.vercel',
  'coverage',
  'test-results',
  'playwright-report',
  '.storybook',
  '__pycache__',
  '.venv-standalone-modern',
  'venv',
  '.openclaw',
  '.opencode',
  '.kilo',
  '.kilocode',
  '.claude',
  '.cursor',
  '.devin',
  '.vscode',
  '.idea',
  '.baseline-snapshots',
  // Graphify / agent artifacts
  'graphify-out',
  'python-graphify',
  'remaining-small-graphify',
  'features-agents-graphify',
  'src/app-graphify',
  'src/lib-hooks-utils-graphify',
  'src/remaining-frontend-graphify',
  'src/server-graphify',
  'src/services-db-graphify',
  'src/components/frontend-complete-graphify',
  'src/components/staff-modal-graphify',
  // Agent / AI config artifacts
  '.agents',
  '.continue',
  '.github',
  '.AMCrules',
  '.cursorignore',
  '.copilotignore',
  '.windsurfrules',
  'ai-config',
  'ai-docs',
  'amc-agents',
  'amc-context',
  'amc-infrastructure',
  'amc-memory',
  'amc-systems',
  'skills',
  // Generated reports and caches
  '.lighthouseci',
  'startup-report',
  'observability',
  'performance',
  'runtime',
  // Virtual envs and build artifacts
  '.hf-cli-venv',
  'env',
  '__pycache__',
  '.pytest_cache',
  // Documents not part of the application codebase
  'patent-application',
  'docs',
  'startup-report',
];

// Scope the audit to the directories that constitute the application codebase.
const INCLUDED_DIRS = [
  'src',
  'public',
  'drizzle',
  'scripts',
  'tests',
  'messages',
  'packages',
  'plugins',
  'tenant-assets',
];

const INCLUDED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.md',
  '.yaml',
  '.yml',
  '.env.example',
  '.env.production',
  '.env.local',
  '.env',
  '.css',
]);

const PATTERNS: Array<{
  category: string;
  pattern: string;
  regex: RegExp;
  extractionTarget: string;
}> = [
  {
    category: 'Branding / Identity',
    pattern: 'Art Medical Center',
    regex: /Art Medical Center/g,
    extractionTarget: 'tenant.config.json (branding.displayName / legalName)',
  },
  {
    category: 'Branding / Identity',
    pattern: 'AMC',
    regex: /\bAMC\b/g,
    extractionTarget: 'tenant.config.json (branding / seo / auth)',
  },
  {
    category: 'Domain / URL',
    pattern: 'artmedicalcenter.com',
    regex: /artmedicalcenter\.com/g,
    extractionTarget: 'tenant.config.json (seo.siteUrl / deployment.customDomain)',
  },
  {
    category: 'Domain / URL',
    pattern: 'artmedicalcenter.pl',
    regex: /artmedicalcenter\.pl/g,
    extractionTarget: 'tenant.config.json (i18n.localeSiteUrls)',
  },
  {
    category: 'Domain / URL',
    pattern: 'artmedicalcenter.de',
    regex: /artmedicalcenter\.de/g,
    extractionTarget: 'tenant.config.json (i18n.localeSiteUrls)',
  },
  {
    category: 'Email',
    pattern: 'amc@artmedicalcenter.com',
    regex: /amc@artmedicalcenter\.com/g,
    extractionTarget: 'tenant.config.json (contact.email)',
  },
  {
    category: 'Email',
    pattern: 'admin@artmedicalcenter.com',
    regex: /admin@artmedicalcenter\.com/g,
    extractionTarget: 'environment variable / tenant.config.json',
  },
  {
    category: 'Phone',
    pattern: '+48797702401',
    regex: /\+48797702401/g,
    extractionTarget: 'tenant.config.json (contact.phone)',
  },
  {
    category: 'Address',
    pattern: 'Mariana Langiewicza',
    regex: /Mariana Langiewicza/g,
    extractionTarget: 'tenant.config.json (contact.address)',
  },
  {
    category: 'Address',
    pattern: 'Szczecin',
    regex: /\bSzczecin\b/g,
    extractionTarget: 'tenant.config.json (contact.address)',
  },
  {
    category: 'Airport',
    pattern: 'SZZ',
    regex: /\bSZZ\b/g,
    extractionTarget: 'tenant.config.json (business.travel / contact.airports)',
  },
  {
    category: 'Airport',
    pattern: 'BER',
    regex: /\bBER\b/g,
    extractionTarget: 'tenant.config.json (business.travel / contact.airports)',
  },
  {
    category: 'Founder',
    pattern: 'dr n. med. Artur Śliwiński',
    regex: /dr n\. med\. Artur Śliwiński/g,
    extractionTarget: 'staff table / tenant.config.json',
  },
  {
    category: 'Storage',
    pattern: 'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
    regex: /pub-565505291ace4bbfb86082c8367bf66c\.r2\.dev/g,
    extractionTarget: 'tenant.config.json (deployment.r2PublicUrl)',
  },
  {
    category: 'Storage',
    pattern: 'cdn.artmedicalcenter.com',
    regex: /cdn\.artmedicalcenter\.com/g,
    extractionTarget: 'tenant.config.json (deployment.r2PublicUrl)',
  },
  {
    category: 'SEO Config',
    pattern: 'ROUTE_LABELS',
    regex: /ROUTE_LABELS/g,
    extractionTarget: 'messages/*.json (routes.* / nav.*)',
  },
  {
    category: 'SEO Config',
    pattern: 'DOCTORS',
    regex: /\bDOCTORS\b/g,
    extractionTarget: 'staff table',
  },
  {
    category: 'SEO Config',
    pattern: 'PROCEDURES',
    regex: /\bPROCEDURES\b/g,
    extractionTarget: 'procedures table',
  },
  {
    category: 'Schema',
    pattern: 'medicalClinicSchema',
    regex: /medicalClinicSchema/g,
    extractionTarget: 'SchemaBuilderService + tenant config',
  },
  {
    category: 'Middleware',
    pattern: 'MARKET_TO_LEGACY_LANDING',
    regex: /MARKET_TO_LEGACY_LANDING/g,
    extractionTarget: 'tenant.config.json (i18n.routeSlugs / features.countryMarkets)',
  },
  {
    category: 'Performance',
    pattern: 'ROUTE_PERFORMANCE_BUDGETS',
    regex: /ROUTE_PERFORMANCE_BUDGETS/g,
    extractionTarget: 'src/config/performanceBudgets.ts + tenant.config.json',
  },
  {
    category: 'Auth',
    pattern: 'AMC Admin',
    regex: /AMC Admin/g,
    extractionTarget: 'tenant.config.json (auth issuer names)',
  },
  {
    category: 'Auth',
    pattern: 'AUTH_TOTP_ISSUER',
    regex: /AUTH_TOTP_ISSUER/g,
    extractionTarget: 'environment variable / tenant.config.json',
  },
  {
    category: 'Auth',
    pattern: 'AUTH_WEBAUTHN_RP_NAME',
    regex: /AUTH_WEBAUTHN_RP_NAME/g,
    extractionTarget: 'environment variable / tenant.config.json',
  },
  {
    category: 'Theme',
    pattern: 'themePresets',
    regex: /themePresets/g,
    extractionTarget: 'src/design-system/tokens/themeFactory.ts',
  },
  {
    category: 'Legacy',
    pattern: 'VITE_',
    regex: /VITE_/g,
    extractionTarget: 'remove / migrate to Next.js env vars',
  },
  {
    category: 'Route',
    pattern: '/zabiegi',
    regex: /\/zabiegi\b/g,
    extractionTarget: 'messages/*.json (routes.procedures)',
  },
  {
    category: 'Route',
    pattern: '/cennik',
    regex: /\/cennik\b/g,
    extractionTarget: 'messages/*.json (routes.pricing)',
  },
  {
    category: 'Route',
    pattern: '/zespol',
    regex: /\/zespol\b/g,
    extractionTarget: 'messages/*.json (routes.staff)',
  },
  {
    category: 'Route',
    pattern: '/kontakt',
    regex: /\/kontakt\b/g,
    extractionTarget: 'messages/*.json (routes.contact)',
  },
  {
    category: 'Route',
    pattern: '/konsultacja',
    regex: /\/konsultacja\b/g,
    extractionTarget: 'messages/*.json (routes.consultation)',
  },
  {
    category: 'Route',
    pattern: '/nasze-centrum',
    regex: /\/nasze-centrum\b/g,
    extractionTarget: 'messages/*.json (routes.center)',
  },
  {
    category: 'Route',
    pattern: '/aktualnosci',
    regex: /\/aktualnosci\b/g,
    extractionTarget: 'messages/*.json (routes.news)',
  },
  {
    category: 'Route',
    pattern: '/galeria',
    regex: /\/galeria\b/g,
    extractionTarget: 'messages/*.json (routes.gallery)',
  },
  {
    category: 'Route',
    pattern: '/dla-pacjentow',
    regex: /\/dla-pacjentow\b/g,
    extractionTarget: 'messages/*.json (routes.patients)',
  },
  {
    category: 'NFZ',
    pattern: 'NFZ',
    regex: /\bNFZ\b/g,
    extractionTarget: 'tenant.config.json (business.certifications)',
  },
];

const ROOT_CONFIG_FILES = new Set([
  'next.config.ts',
  'next.config.js',
  'tailwind.config.js',
  'tailwind.config.ts',
  'postcss.config.js',
  'package.json',
  'pnpm-workspace.yaml',
  'turbo.json',
  'tsconfig.json',
  'drizzle.config.ts',
  'vitest.config.js',
  'playwright.config.ts',
  'eslint.config.js',
  '.env.example',
  '.env.production',
  '.env.local',
  '.env',
  'vercel.json',
]);

function isIncluded(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  const parts = normalized.split('/');
  const fileName = parts.pop() ?? '';
  const relativeDir = parts.slice(parts.indexOf('AMC') + 1).join('/');
  const topLevelDir = parts[parts.indexOf('AMC') + 1] ?? '';

  if (EXCLUDED_DIRS.some((dir) => normalized.includes(`/${dir}/`) || normalized.endsWith(`/${dir}`))) {
    return false;
  }

  // Root config files are included
  if (parts.length === parts.indexOf('AMC') + 1 && ROOT_CONFIG_FILES.has(fileName)) {
    return true;
  }

  // Only scan application directories
  if (!INCLUDED_DIRS.includes(topLevelDir)) {
    return false;
  }

  if (normalized.includes('/.next/') || normalized.includes('/.vercel/')) return false;
  const ext = extname(path);
  if (ext && !INCLUDED_EXTENSIONS.has(ext)) return false;
  if (fileName.startsWith('.env')) {
    return true;
  }
  return true;
}

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    const normalized = fullPath.replace(/\\/g, '/');
    if (EXCLUDED_DIRS.some((d) => normalized.includes(`/${d}/`) || normalized.endsWith(`/${d}`))) {
      continue;
    }
    if (entry.isDirectory()) {
      results.push(...walk(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function getContext(line: string, matchStart: number, matchEnd: number, radius = 80): string {
  const start = Math.max(0, matchStart - radius);
  const end = Math.min(line.length, matchEnd + radius);
  return line.slice(start, end).trim();
}

function audit(): AuditSummary {
  const files = walk(ROOT);

  const findings: Finding[] = [];
  let scannedFiles = 0;

  for (const file of files) {
    if (!isIncluded(file)) continue;
    scannedFiles++;
    const content = readFileSync(file, 'utf-8');
    const lines = content.split('\n');
    const relPath = relative(ROOT, file);

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      for (const { category, pattern, regex, extractionTarget } of PATTERNS) {
        regex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(line)) !== null) {
          const matchStart = match.index;
          const matchEnd = matchStart + match[0].length;
          findings.push({
            category,
            pattern,
            file: relPath,
            line: lineIndex + 1,
            column: matchStart + 1,
            context: getContext(line, matchStart, matchEnd),
            value: match[0],
            extractionTarget,
          });
        }
      }
    }
  }

  const byCategory: Record<string, number> = {};
  const byExtractionTarget: Record<string, number> = {};
  for (const f of findings) {
    byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
    byExtractionTarget[f.extractionTarget] = (byExtractionTarget[f.extractionTarget] ?? 0) + 1;
  }

  return {
    generatedAt: new Date().toISOString(),
    baselineTag: 'v2026.06.26-baseline',
    baselineCommit: 'a026327365f8095aae893272f6c709365ee7dd19',
    totalFiles: scannedFiles,
    totalFindings: findings.length,
    byCategory,
    byExtractionTarget,
    findings,
  };
}

function renderMarkdown(summary: AuditSummary): string {
  const lines: string[] = [
    '# Hardcoded AMC Values Inventory',
    '',
    `**Generated:** ${summary.generatedAt}`,
    `**Baseline tag:** ${summary.baselineTag}`,
    `**Baseline commit:** ${summary.baselineCommit}`,
    `**Files scanned:** ${summary.totalFiles}`,
    `**Total findings:** ${summary.totalFindings}`,
    '',
    '## Findings by Category',
    '',
    '| Category | Count |',
    '|----------|-------|',
    ...Object.entries(summary.byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => `| ${category} | ${count} |`),
    '',
    '## Findings by Extraction Target',
    '',
    '| Target | Count |',
    '|--------|-------|',
    ...Object.entries(summary.byExtractionTarget)
      .sort((a, b) => b[1] - a[1])
      .map(([target, count]) => `| ${target} | ${count} |`),
    '',
    '## Detailed Findings',
    '',
    '| Category | Pattern | File | Line | Column | Context | Extraction Target |',
    '|----------|---------|------|------|--------|---------|-------------------|',
    ...summary.findings.map((f) => {
      const context = f.context.replace(/\|/g, '\\|').replace(/\n/g, ' ');
      return `| ${f.category} | \`${f.pattern}\` | ${f.file} | ${f.line} | ${f.column} | \`${context}\` | ${f.extractionTarget} |`;
    }),
    '',
    '## Methodology',
    '',
    'This inventory was generated by `scripts/audit-hardcoded-values.ts`. It scans the codebase for literal strings that encode AMC-specific identity, contact, route, SEO, storage, or auth values. The extraction target column indicates where each value should move in subsequent phases.',
    '',
    '## Next Steps',
    '',
    '1. Review and sign off this inventory.',
    '2. Proceed to Phase 2: create `tenant.config.json` for AMC and migrate each category to its target.',
    '3. Add an ESLint rule to prevent new hardcoded AMC literals from entering the codebase.',
    '',
  ];
  return lines.join('\n');
}

const outDir = join(ROOT, 'docs', 'audits');
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const summary = audit();
writeFileSync(join(outDir, 'HARDCODED_VALUES_INVENTORY.json'), JSON.stringify(summary, null, 2));
writeFileSync(join(outDir, 'HARDCODED_VALUES_INVENTORY.md'), renderMarkdown(summary));

console.log(`Scanned ${summary.totalFiles} files.`);
console.log(`Found ${summary.totalFindings} hardcoded AMC-specific occurrences.`);
console.log(`Reports written to:`);
console.log(`  - ${relative(ROOT, join(outDir, 'HARDCODED_VALUES_INVENTORY.json'))}`);
console.log(`  - ${relative(ROOT, join(outDir, 'HARDCODED_VALUES_INVENTORY.md'))}`);
