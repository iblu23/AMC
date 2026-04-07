#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = new Set(process.argv.slice(2));
const writeChangelog = args.has('--write-changelog');
const applyVersion = args.has('--apply-version');
const createTag = args.has('--create-tag');
const exportGitHubEnv = args.has('--github-env');

function run(cmd) {
    return execSync(cmd, { stdio: ['pipe', 'pipe', 'pipe'] })
        .toString()
        .trim();
}

function safeRun(cmd) {
    try {
        return run(cmd);
    } catch {
        return '';
    }
}

function parseVersion(version) {
    const [major, minor, patch] = version.split('.').map((v) => Number.parseInt(v, 10));
    return { major, minor, patch };
}

function bumpVersion(version, bumpType) {
    const parsed = parseVersion(version);
    if (bumpType === 'major') return `${parsed.major + 1}.0.0`;
    if (bumpType === 'minor') return `${parsed.major}.${parsed.minor + 1}.0`;
    return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
}

function classifyCommit(message) {
    if (/BREAKING CHANGE|!:/.test(message)) return 'major';
    if (/^feat(\(.+\))?:/.test(message)) return 'minor';
    if (/^(fix|perf|refactor|docs|test|chore)(\(.+\))?:/.test(message)) return 'patch';
    return 'patch';
}

function highestBump(commits) {
    let level = 'patch';
    for (const message of commits) {
        const classification = classifyCommit(message);
        if (classification === 'major') return 'major';
        if (classification === 'minor') level = 'minor';
    }
    return level;
}

function changelogSections(commits) {
    const sections = {
        Features: [],
        Fixes: [],
        Performance: [],
        Refactor: [],
        Docs: [],
        Tests: [],
        Chore: [],
    };

    for (const c of commits) {
        if (/^feat(\(.+\))?:/.test(c)) sections.Features.push(c);
        else if (/^fix(\(.+\))?:/.test(c)) sections.Fixes.push(c);
        else if (/^perf(\(.+\))?:/.test(c)) sections.Performance.push(c);
        else if (/^refactor(\(.+\))?:/.test(c)) sections.Refactor.push(c);
        else if (/^docs(\(.+\))?:/.test(c)) sections.Docs.push(c);
        else if (/^test(\(.+\))?:/.test(c)) sections.Tests.push(c);
        else sections.Chore.push(c);
    }

    return sections;
}

const packageJsonPath = join(process.cwd(), 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
const currentVersion = packageJson.version || '0.0.0';

const lastTag = safeRun('git describe --tags --abbrev=0');
const range = lastTag ? `${lastTag}..HEAD` : 'HEAD';
const rawCommits = safeRun(`git log ${range} --pretty=%s`);
const commits = rawCommits
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

if (commits.length === 0) {
    console.log('[step10-release] no commits found for release planning.');
    process.exit(0);
}

const bumpType = highestBump(commits);
const nextVersion = bumpVersion(currentVersion, bumpType);
const sections = changelogSections(commits);

let releaseNotes = `# ${nextVersion}\\n\\n`;
for (const [section, items] of Object.entries(sections)) {
    if (items.length === 0) continue;
    releaseNotes += `## ${section}\\n`;
    for (const item of items) {
        releaseNotes += `- ${item}\\n`;
    }
    releaseNotes += '\\n';
}

const notesDir = join(process.cwd(), 'release-notes');
if (!existsSync(notesDir)) {
    mkdirSync(notesDir, { recursive: true });
}

const notesPath = join(notesDir, `${nextVersion}.md`);
writeFileSync(notesPath, releaseNotes, 'utf8');
console.log(`[step10-release] wrote ${notesPath}`);
console.log(`[step10-release] bump type: ${bumpType}`);
console.log(`[step10-release] current version: ${currentVersion}`);
console.log(`[step10-release] next version: ${nextVersion}`);

if (writeChangelog) {
    const changelogPath = join(process.cwd(), 'CHANGELOG.md');
    const existing = existsSync(changelogPath) ? readFileSync(changelogPath, 'utf8') : '';
    const merged = `${releaseNotes.trim()}\\n\\n${existing}`;
    writeFileSync(changelogPath, merged, 'utf8');
    console.log('[step10-release] updated CHANGELOG.md');
}

if (applyVersion) {
    execSync(`npm version ${nextVersion} --no-git-tag-version`, { stdio: 'inherit' });
    console.log(`[step10-release] applied package version ${nextVersion}`);
}

if (createTag) {
    const existingTag = safeRun(`git tag -l v${nextVersion}`);
    if (existingTag.trim() === `v${nextVersion}`) {
        console.log(`[step10-release] tag v${nextVersion} already exists; skipping creation`);
    } else {
        execSync(`git tag v${nextVersion}`, { stdio: 'inherit' });
        console.log(`[step10-release] created tag v${nextVersion}`);
    }
}

if (exportGitHubEnv && process.env.GITHUB_ENV) {
    const envLine = `RELEASE_VERSION=${nextVersion}\nRELEASE_TAG=v${nextVersion}\n`;
    writeFileSync(process.env.GITHUB_ENV, envLine, { flag: 'a' });
    console.log('[step10-release] exported RELEASE_VERSION and RELEASE_TAG to GITHUB_ENV');
}

console.log('[step10-release] suggested next steps:');
console.log(`- npm version ${nextVersion} --no-git-tag-version`);
console.log(`- git tag v${nextVersion}`);
console.log('- git push --follow-tags');
