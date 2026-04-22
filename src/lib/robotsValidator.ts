/**
 * Robots.txt validation and URL testing utilities.
 * Provides syntax validation and path-based access testing against robots.txt rules.
 */

import type { RobotsTxtConfig, RobotsUserAgentRule } from './globalSeoConfig';

export interface RobotsSyntaxError {
  rule: number;
  field: string;
  message: string;
  severity: 'warning' | 'error';
}

export interface RobotsTestResult {
  path: string;
  allowed: boolean;
  matchedRule: number | null;
  matchedUserAgent: string | null;
  matchedDirective: 'allow' | 'disallow' | null;
}

export interface RobotsValidationResult {
  valid: boolean;
  errors: RobotsSyntaxError[];
  warnings: RobotsSyntaxError[];
}

/**
 * Validates robots.txt configuration for syntax and structural errors.
 * Returns warnings (non-blocking) and errors (blocking issues).
 */
export function validateRobotsTxtConfig(config: RobotsTxtConfig): RobotsValidationResult {
  const errors: RobotsSyntaxError[] = [];
  const warnings: RobotsSyntaxError[] = [];

  // Validate rules
  config.rules.forEach((rule, ruleIdx) => {
    // Check user-agent
    if (!rule.userAgent || rule.userAgent.trim() === '') {
      errors.push({
        rule: ruleIdx,
        field: 'userAgent',
        message: 'User-agent cannot be empty',
        severity: 'error',
      });
    }

    // Check for invalid characters in paths
    const allPaths = [...(rule.allow ?? []), ...(rule.disallow ?? [])];
    allPaths.forEach((path) => {
      if (!path.startsWith('/')) {
        warnings.push({
          rule: ruleIdx,
          field: 'paths',
          message: `Path "${path}" should start with "/" (treating as relative)`,
          severity: 'warning',
        });
      }
      if (path.includes(' ') && !path.includes('%20')) {
        warnings.push({
          rule: ruleIdx,
          field: 'paths',
          message: `Path "${path}" contains unencoded spaces (should be %20)`,
          severity: 'warning',
        });
      }
    });

    // Check crawl-delay
    if (rule.crawlDelay !== null && rule.crawlDelay !== undefined) {
      if (rule.crawlDelay < 0) {
        errors.push({
          rule: ruleIdx,
          field: 'crawlDelay',
          message: 'Crawl-delay cannot be negative',
          severity: 'error',
        });
      }
      if (rule.crawlDelay > 3600) {
        warnings.push({
          rule: ruleIdx,
          field: 'crawlDelay',
          message: `Crawl-delay ${rule.crawlDelay}s is very high (1 hour max recommended)`,
          severity: 'warning',
        });
      }
    }

    // Warn if both Allow and Disallow are empty
    if ((!rule.allow || rule.allow.length === 0) && (!rule.disallow || rule.disallow.length === 0)) {
      warnings.push({
        rule: ruleIdx,
        field: 'paths',
        message: 'This rule has no Allow or Disallow directives (will have no effect)',
        severity: 'warning',
      });
    }
  });

  // Validate sitemaps
  config.sitemaps.forEach((sitemap, idx) => {
    if (!sitemap.toLowerCase().startsWith('http://') && !sitemap.toLowerCase().startsWith('https://')) {
      errors.push({
        rule: -1,
        field: `sitemaps[${idx}]`,
        message: 'Sitemap URL must be absolute (start with http:// or https://)',
        severity: 'error',
      });
    }
  });

  // Validate host
  if (config.host && config.host.trim()) {
    if (config.host.includes('http://') || config.host.includes('https://')) {
      warnings.push({
        rule: -1,
        field: 'host',
        message: 'Host should not include protocol (just domain like "example.com")',
        severity: 'warning',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Tests whether a given path would be allowed/disallowed by robots.txt rules.
 * Returns which rule matched and the resulting decision.
 */
export function testPathAgainstRobots(
  path: string,
  config: RobotsTxtConfig,
  userAgent: string = '*'
): RobotsTestResult {
  // Normalize path
  let normalizedPath = path.trim();
  if (!normalizedPath.startsWith('/')) {
    normalizedPath = '/' + normalizedPath;
  }

  // Find the most specific rule for the user-agent
  let applicableRule: (RobotsUserAgentRule & { index: number }) | null = null;

  // First look for exact user-agent match
  for (let i = 0; i < config.rules.length; i++) {
    const rule = config.rules[i];
    if (rule.userAgent.toLowerCase() === userAgent.toLowerCase()) {
      applicableRule = { ...rule, index: i };
      break;
    }
  }

  // Fall back to wildcard
  if (!applicableRule) {
    for (let i = 0; i < config.rules.length; i++) {
      const rule = config.rules[i];
      if (rule.userAgent === '*') {
        applicableRule = { ...rule, index: i };
        break;
      }
    }
  }

  if (!applicableRule) {
    // No rules at all - allow by default
    return {
      path: normalizedPath,
      allowed: true,
      matchedRule: null,
      matchedUserAgent: null,
      matchedDirective: null,
    };
  }

  // Find the most specific match (longest pattern wins, allow wins on tie)
  let longestMatchLength = -1;
  let matchedDirective: 'allow' | 'disallow' | null = null;

  // Check disallow rules
  for (const disallowPath of applicableRule.disallow ?? []) {
    if (pathMatchesPattern(normalizedPath, disallowPath)) {
      if (disallowPath.length >= longestMatchLength) {
        longestMatchLength = disallowPath.length;
        matchedDirective = 'disallow';
      }
    }
  }

  // Check allow rules (can override disallow if longer or equal length)
  for (const allowPath of applicableRule.allow ?? []) {
    if (pathMatchesPattern(normalizedPath, allowPath)) {
      if (allowPath.length >= longestMatchLength) {
        longestMatchLength = allowPath.length;
        matchedDirective = 'allow';
      }
    }
  }

  // If no directive matched, allow by default
  const allowed = matchedDirective !== 'disallow';

  return {
    path: normalizedPath,
    allowed,
    matchedRule: applicableRule.index,
    matchedUserAgent: applicableRule.userAgent,
    matchedDirective,
  };
}

/**
 * Simple robots.txt path pattern matching.
 * Supports wildcards (*) but not regex.
 * Matching is prefix-based (greedy left-to-right).
 */
function pathMatchesPattern(path: string, pattern: string): boolean {
  if (!pattern) return false;

  // Exact match
  if (pattern === path) return true;

  // Escape special regex characters except we'll handle * and $ specially
  // Characters to escape: . + ^ { } ( ) | [ ] \
  let regexStr = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');

  // Handle * wildcard
  regexStr = regexStr.replace(/\\\*/g, '.*');

  // Handle $ anchor at the end
  // If pattern ended with $, it's now escaped as \$ at the end of regexStr
  const endsWithAnchor = regexStr.endsWith('\\$');
  if (endsWithAnchor) {
    regexStr = regexStr.slice(0, -2) + '$';
  }

  try {
    const regex = new RegExp('^' + regexStr);
    return regex.test(path);
  } catch {
    // Fallback to simple prefix match if regex fails
    return path.startsWith(pattern);
  }
}

/**
 * Generate summary of robots.txt for documentation/display.
 */
export function summarizeRobotsTxtConfig(config: RobotsTxtConfig): string {
  const lines: string[] = [];

  lines.push(`Rules: ${config.rules.length}`);
  config.rules.forEach((rule, idx) => {
    lines.push(`  ${idx + 1}. User-Agent: ${rule.userAgent}`);
    if (rule.allow?.length) lines.push(`     Allow: ${rule.allow.length} patterns`);
    if (rule.disallow?.length) lines.push(`     Disallow: ${rule.disallow.length} patterns`);
  });

  if (config.sitemaps.length > 0) {
    lines.push(`Sitemaps: ${config.sitemaps.length}`);
  }

  if (config.host) {
    lines.push(`Host: ${config.host}`);
  }

  return lines.join('\n');
}
