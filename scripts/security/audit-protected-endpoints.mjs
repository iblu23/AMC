import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const API_ROOT = path.join(ROOT, 'src', 'app', 'api');
const OUTPUT_PATH = path.join(
    ROOT,
    'summaries',
    `protected-endpoints-audit-${new Date().toISOString().slice(0, 10)}.md`
);

const AUTH_MARKERS = [
    'requireAdminRole',
    'requirePermission',
    'requireTranslationPermission',
    'requireAdmin(',
    'requirePriceManage(',
    'requireAdminManage(',
    'verifyToken(',
    'getAuthToken(',
    'authenticateRequest',
    'getCurrentUser',
    'decoded.role',
];

const CONTROLLER_AUTH_MARKERS = [
    'updateAdminUserRole',
    'updateAdminUserEmail',
    'resetAdminUserPassword',
    'getAdminUserSessionOverview',
    'terminateAdminUserSessions',
    'listAdminUsers',
    'deleteAdminUser',
    'changePassword',
    'twoFactorStatus',
    'setupTwoFactor',
    'verifyTwoFactor',
    'regenerateRecoveryCodes',
    'disableTwoFactor',
    'beginWebauthnRegistration',
    'finishWebauthnRegistration',
    'beginWebauthnAuthentication',
    'finishWebauthnAuthentication',
    'listWebauthnCredentials',
    'revokeWebauthnCredential',
];

const SENSITIVE_PREFIXES = [
    '/api/translations',
    '/api/dashboard',
    '/api/patients',
    '/api/privacy',
    '/api/data',
    '/api/price-management',
    '/api/content-locations',
    '/api/locations',
];

function walkRoutes(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const target = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walkRoutes(target, out);
            continue;
        }

        if (entry.isFile() && entry.name === 'route.ts') {
            out.push(target);
        }
    }

    return out;
}

function toApiPath(absPath) {
    const relative = path.relative(API_ROOT, path.dirname(absPath)).split(path.sep).join('/');
    return `/api${relative ? `/${relative}` : ''}`;
}

function parseMethods(source) {
    return [
        ...source.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\(/g),
    ].map((match) => match[1]);
}

function hasAuthInRoute(source) {
    return AUTH_MARKERS.some((marker) => source.includes(marker));
}

function hasDelegatedAuthController(source) {
    return CONTROLLER_AUTH_MARKERS.some((marker) => source.includes(marker));
}

const routes = walkRoutes(API_ROOT).map((filePath) => {
    const source = fs.readFileSync(filePath, 'utf8');
    const methods = parseMethods(source);
    const apiPath = toApiPath(filePath);

    const directAuth = hasAuthInRoute(source);
    const delegatedAuth = hasDelegatedAuthController(source);
    const sensitive = SENSITIVE_PREFIXES.some(
        (prefix) => apiPath === prefix || apiPath.startsWith(`${prefix}/`)
    );

    return {
        filePath,
        apiPath,
        methods,
        directAuth,
        delegatedAuth,
        sensitive,
    };
});

const sensitiveRoutes = routes.filter((route) => route.sensitive && route.methods.length > 0);
const potentialGaps = sensitiveRoutes.filter((route) => !route.directAuth && !route.delegatedAuth);

const reportLines = [
    '# Protected Endpoints Authorization Audit',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Scope',
    '',
    '- Source: src/app/api/**/route.ts',
    '- Focus: sensitive prefixes and auth markers in route handlers',
    '- Marker policy: direct route auth helper or delegated auth-controller pattern',
    '',
    '## Summary',
    '',
    `- Total API route files scanned: ${routes.length}`,
    `- Sensitive routes scanned: ${sensitiveRoutes.length}`,
    `- Sensitive routes with potential missing authorization markers: ${potentialGaps.length}`,
    '',
    '## Potential Gaps',
    '',
];

if (potentialGaps.length === 0) {
    reportLines.push('- No sensitive route gaps detected by marker-based scan.');
} else {
    for (const route of potentialGaps) {
        reportLines.push(
            `- ${route.apiPath} (${route.methods.join(', ')}) -> ${path.relative(ROOT, route.filePath).split(path.sep).join('/')}`
        );
    }
}

reportLines.push('', '## Sensitive Route Coverage', '');
for (const route of sensitiveRoutes) {
    const mode = route.directAuth ? 'direct-auth' : route.delegatedAuth ? 'delegated-auth' : 'none';
    reportLines.push(`- ${route.apiPath} (${route.methods.join(', ')}) [${mode}]`);
}

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, `${reportLines.join('\n')}\n`, 'utf8');

console.log(OUTPUT_PATH);
