/**
 * SEO Governance Engine - Rule Evaluation & Decision Making
 * Enterprise-grade crawl/index governance with conflict detection
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 19: Deployment & Release Intelligence
 */

import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    type GovernanceRule,
    type RuleConditionGroup,
    type RuleActionConfig,
    type GovernanceDecision,
    type RuleEvaluationResult,
    type GovernanceConflict,
    type IndexTier,
    type CrawlTier,
    type RuleCondition,
    INDEX_TIER_CONFIGS,
    CRAWL_TIER_CONFIGS,
    getCrawlTierForIndexTier,
    getIndexTierForScore,
    type SimulationRequest,
    type SimulationResult,
    type BatchGovernanceRequest,
    type BatchGovernanceResponse,
    type EmergencyControl,
    type GovernanceAuditLog,
} from '@/lib/seoIndexGovernance';
import { parseVirtualSeoUrl } from './virtualSeoExplorerService';

// ============================================================================
// RULE REGISTRY & FETCHING
// ============================================================================

let ruleCache: GovernanceRule[] | null = null;
let ruleCacheExpires = 0;
const RULE_CACHE_TTL_MS = 60000; // 1 minute

export async function getActiveRules(): Promise<GovernanceRule[]> {
    const now = Date.now();

    if (ruleCache && ruleCacheExpires > now) {
        return ruleCache;
    }

    const { rows } = await query<GovernanceRule>(`
        SELECT * FROM seo_governance_active_rules
        ORDER BY priority DESC, created_at ASC
    `);

    ruleCache = rows;
    ruleCacheExpires = now + RULE_CACHE_TTL_MS;

    return rows;
}

export function invalidateRuleCache(): void {
    ruleCache = null;
    ruleCacheExpires = 0;
}

// ============================================================================
// RULE EVALUATION ENGINE
// ============================================================================

export async function evaluateRulesForUrl(
    url: string,
    context?: {
        qualityScore?: number;
        hasOverride?: boolean;
        isAiGenerated?: boolean;
    }
): Promise<RuleEvaluationResult[]> {
    const rules = await getActiveRules();
    const results: RuleEvaluationResult[] = [];

    for (const rule of rules) {
        // Check scope matching first
        if (!matchesScope(url, rule.scope)) {
            continue;
        }

        // Check schedule
        if (!isRuleActive(rule.schedule)) {
            continue;
        }

        // Evaluate conditions
        const conditionsMet = evaluateConditionGroup(rule.conditions, context || {});

        results.push({
            url,
            ruleId: rule.id,
            ruleName: rule.name,
            matched: conditionsMet.allMet,
            conditionsMet: conditionsMet.details,
            actions: rule.actions,
            appliedAt: new Date().toISOString(),
        });
    }

    return results;
}

function matchesScope(
    url: string,
    scope: GovernanceRule['scope']
): boolean {
    // Check explicit URLs
    if (scope.urls?.length) {
        return scope.urls.includes(url);
    }

    // Check URL patterns
    if (scope.urlPatterns?.length) {
        return scope.urlPatterns.some(pattern => {
            const regex = new RegExp(pattern.replace(/\*/g, '.*'));
            return regex.test(url);
        });
    }

    // If no scope restrictions, apply to all
    return true;
}

function isRuleActive(schedule?: GovernanceRule['schedule']): boolean {
    if (!schedule) return true;

    const now = new Date();

    if (schedule.activeFrom) {
        const from = new Date(schedule.activeFrom);
        if (now < from) return false;
    }

    if (schedule.activeUntil) {
        const until = new Date(schedule.activeUntil);
        if (now > until) return false;
    }

    return true;
}

function evaluateConditionGroup(
    group: RuleConditionGroup,
    context: Record<string, unknown>
): { allMet: boolean; details: Array<{ condition: RuleCondition; expected: unknown; actual: unknown; matched: boolean }> } {
    const details: Array<{ condition: RuleCondition; expected: unknown; actual: unknown; matched: boolean }> = [];
    const results: boolean[] = [];

    // Evaluate direct conditions
    for (const condition of group.conditions) {
        const actual = getContextValue(condition.type, context);
        const matched = compareValues(actual, condition.operator, condition.value);
        const finalMatched = condition.negate ? !matched : matched;

        results.push(finalMatched);
        details.push({
            condition: condition.type,
            expected: condition.value,
            actual,
            matched: finalMatched,
        });
    }

    // Evaluate nested groups
    if (group.groups) {
        for (const nestedGroup of group.groups) {
            const nested = evaluateConditionGroup(nestedGroup, context);
            results.push(nested.allMet);
            details.push(...nested.details);
        }
    }

    // Apply operator
    const allMet = group.operator === 'AND'
        ? results.every(r => r)
        : results.some(r => r);

    return { allMet, details };
}

function getContextValue(conditionType: string, context: Record<string, unknown>): unknown {
    switch (conditionType) {
        case 'quality_score_below':
        case 'quality_score_above':
            return context.qualityScore ?? 50;
        case 'has_content_override':
            return context.hasOverride ?? false;
        case 'is_ai_generated':
            return context.isAiGenerated ?? false;
        default:
            return undefined;
    }
}

function compareValues(actual: unknown, operator: string, expected: unknown): boolean {
    switch (operator) {
        case 'equals': return actual === expected;
        case 'not_equals': return actual !== expected;
        case 'contains':
            if (typeof actual === 'string' && typeof expected === 'string') {
                return actual.includes(expected);
            }
            return false;
        case 'gt': return (actual as number) > (expected as number);
        case 'lt': return (actual as number) < (expected as number);
        case 'gte': return (actual as number) >= (expected as number);
        case 'lte': return (actual as number) <= (expected as number);
        case 'regex':
            if (typeof actual === 'string' && typeof expected === 'string') {
                return new RegExp(expected).test(actual);
            }
            return false;
        default: return false;
    }
}

// ============================================================================
// GOVERNANCE DECISION ENGINE
// ============================================================================

export async function computeGovernanceDecision(
    url: string,
    options: {
        qualityScore?: number;
        forceTier?: IndexTier;
        emergencyControls?: EmergencyControl[];
    } = {}
): Promise<GovernanceDecision> {
    const parsed = parseVirtualSeoUrl(url);
    if (!parsed.isValid) {
        throw new Error(`Invalid URL: ${url}`);
    }

    const { locale, procedureSlug, locationSlug } = parsed;

    // Evaluate rules
    const ruleResults = await evaluateRulesForUrl(url, {
        qualityScore: options.qualityScore,
    });

    // Get applicable rules (those that matched)
    const applicableRules = ruleResults.filter(r => r.matched);

    // Determine index tier
    let indexTier: IndexTier = options.qualityScore
        ? getIndexTierForScore(options.qualityScore)
        : 'tier_3_standard';

    // Apply rule-based tier overrides
    for (const rule of applicableRules) {
        for (const action of rule.actions) {
            if (action.action === 'set_index_tier' && action.value) {
                indexTier = action.value as IndexTier;
            }
            if (action.action === 'force_noindex') {
                indexTier = 'tier_5_excluded';
            }
            if (action.action === 'force_index' && indexTier === 'tier_5_excluded') {
                indexTier = 'tier_3_standard';
            }
        }
    }

    // Apply forced tier
    if (options.forceTier) {
        indexTier = options.forceTier;
    }

    // Apply emergency controls
    if (options.emergencyControls) {
        for (const control of options.emergencyControls) {
            if (control.status === 'active' && matchesEmergencyScope(url, control)) {
                if (control.action?.noindex) {
                    indexTier = 'tier_5_excluded';
                }
            }
        }
    }

    const tierConfig = INDEX_TIER_CONFIGS[indexTier];
    const crawlTier = getCrawlTierForIndexTier(indexTier);
    const crawlConfig = CRAWL_TIER_CONFIGS[crawlTier];

    // Detect conflicts
    const conflicts = detectConflicts(indexTier, crawlTier, ruleResults, applicableRules);

    const decision: GovernanceDecision = {
        url,
        procedureSlug,
        locationSlug,
        locale,
        indexDecision: {
            tier: indexTier,
            robotsDirective: tierConfig.defaultRobots,
            reason: applicableRules.length > 0
                ? `Set by rules: ${applicableRules.map(r => r.ruleName).join(', ')}`
                : 'Default based on quality score',
            overridden: !!options.forceTier,
        },
        crawlDecision: {
            tier: crawlTier,
            frequency: crawlConfig.freshnessHours < 1000
                ? `${crawlConfig.freshnessHours}h`
                : 'never',
            budgetPriority: crawlConfig.budgetAllocation,
            reason: `Inherited from index tier: ${indexTier}`,
        },
        sitemapDecision: {
            include: indexTier !== 'tier_5_excluded',
            priority: tierConfig.sitemapPriority,
            changefreq: tierConfig.crawlFrequency === 'hourly' ? 'daily'
                : tierConfig.crawlFrequency === 'daily' ? 'daily'
                : tierConfig.crawlFrequency === 'weekly' ? 'weekly'
                : 'monthly',
            reason: indexTier === 'tier_5_excluded' ? 'Excluded tier' : 'Standard inclusion',
        },
        canonicalDecision: {
            url,
            selfReferencing: true,
            reason: 'Self-canonical by default',
        },
        appliedRules: ruleResults,
        conflicts,
        warnings: conflicts.map(c => c.description),
        computedAt: new Date().toISOString(),
    };

    return decision;
}

function matchesEmergencyScope(url: string, control: EmergencyControl): boolean {
    if (control.scope.allUrls) return true;
    if (control.scope.urls?.includes(url)) return true;
    if (control.scope.patterns?.some(p => new RegExp(p).test(url))) return true;
    return false;
}

// ============================================================================
// CONFLICT DETECTION
// ============================================================================

function detectConflicts(
    indexTier: IndexTier,
    crawlTier: CrawlTier,
    allResults: RuleEvaluationResult[],
    applicableRules: RuleEvaluationResult[]
): GovernanceConflict[] {
    const conflicts: GovernanceConflict[] = [];

    // Detect index/noindex conflicts
    const noindexRules = applicableRules.filter(r =>
        r.actions.some(a => a.action === 'force_noindex')
    );
    const indexRules = applicableRules.filter(r =>
        r.actions.some(a => a.action === 'force_index')
    );

    if (noindexRules.length > 0 && indexRules.length > 0) {
        conflicts.push({
            id: crypto.randomUUID(),
            type: 'index_noindex',
            severity: 'critical',
            description: `Conflicting index directives: ${noindexRules.length} noindex rules vs ${indexRules.length} index rules`,
            conflictingRules: [...noindexRules.map(r => r.ruleId), ...indexRules.map(r => r.ruleId)],
            suggestedResolution: 'Review rule priorities or adjust rule conditions to prevent overlap',
            autoResolvable: false,
            detectedAt: new Date().toISOString(),
        });
    }

    // Detect crawl/index mismatches
    if (crawlTier === 'crawl_never' && indexTier !== 'tier_5_excluded') {
        conflicts.push({
            id: crypto.randomUUID(),
            type: 'crawl_block_index',
            severity: 'high',
            description: 'Page is set to index but crawl tier is \'never\' - search engines cannot discover content',
            conflictingRules: applicableRules.map(r => r.ruleId),
            suggestedResolution: 'Either allow crawling or set to noindex',
            autoResolvable: true,
            detectedAt: new Date().toISOString(),
        });
    }

    // Detect tier override conflicts
    const tierRules = applicableRules.filter(r =>
        r.actions.some(a => a.action === 'set_index_tier')
    );

    if (tierRules.length > 1) {
        conflicts.push({
            id: crypto.randomUUID(),
            type: 'tier_override',
            severity: 'medium',
            description: `Multiple tier override rules applying: ${tierRules.map(r => r.ruleName).join(', ')}`,
            conflictingRules: tierRules.map(r => r.ruleId),
            suggestedResolution: 'Review rule priorities - only highest priority rule should apply',
            autoResolvable: true,
            detectedAt: new Date().toISOString(),
        });
    }

    return conflicts;
}

// ============================================================================
// DECISION PERSISTENCE
// ============================================================================

export async function storeGovernanceDecision(decision: GovernanceDecision): Promise<void> {
    await query(`
        INSERT INTO seo_governance_decisions (
            url, procedure_slug, location_slug, locale,
            index_tier, robots_directive, index_reason, index_overridden,
            crawl_tier, crawl_frequency, crawl_budget_priority, crawl_reason,
            sitemap_include, sitemap_priority, sitemap_changefreq, sitemap_reason,
            canonical_url, canonical_self_referencing, canonical_reason,
            applied_rules, conflicts, warnings,
            computed_at, expires_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
        ON CONFLICT (url) DO UPDATE SET
            index_tier = EXCLUDED.index_tier,
            robots_directive = EXCLUDED.robots_directive,
            index_reason = EXCLUDED.index_reason,
            index_overridden = EXCLUDED.index_overridden,
            crawl_tier = EXCLUDED.crawl_tier,
            crawl_frequency = EXCLUDED.crawl_frequency,
            crawl_budget_priority = EXCLUDED.crawl_budget_priority,
            crawl_reason = EXCLUDED.crawl_reason,
            sitemap_include = EXCLUDED.sitemap_include,
            sitemap_priority = EXCLUDED.sitemap_priority,
            sitemap_changefreq = EXCLUDED.sitemap_changefreq,
            sitemap_reason = EXCLUDED.sitemap_reason,
            canonical_url = EXCLUDED.canonical_url,
            canonical_self_referencing = EXCLUDED.canonical_self_referencing,
            canonical_reason = EXCLUDED.canonical_reason,
            applied_rules = EXCLUDED.applied_rules,
            conflicts = EXCLUDED.conflicts,
            warnings = EXCLUDED.warnings,
            computed_at = EXCLUDED.computed_at,
            expires_at = EXCLUDED.expires_at,
            updated_at = NOW()
    `, [
        decision.url,
        decision.procedureSlug,
        decision.locationSlug,
        decision.locale,
        decision.indexDecision.tier,
        decision.indexDecision.robotsDirective,
        decision.indexDecision.reason,
        decision.indexDecision.overridden,
        decision.crawlDecision.tier,
        decision.crawlDecision.frequency,
        decision.crawlDecision.budgetPriority,
        decision.crawlDecision.reason,
        decision.sitemapDecision.include,
        decision.sitemapDecision.priority,
        decision.sitemapDecision.changefreq,
        decision.sitemapDecision.reason,
        decision.canonicalDecision.url,
        decision.canonicalDecision.selfReferencing,
        decision.canonicalDecision.reason,
        JSON.stringify(decision.appliedRules),
        JSON.stringify(decision.conflicts),
        decision.warnings,
        decision.computedAt,
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24hr expiry
    ]);
}

// ============================================================================
// SIMULATION / DRY RUN
// ============================================================================

export async function runSimulation(
    request: SimulationRequest,
    createdBy: number
): Promise<SimulationResult> {
    const simId = crypto.randomUUID();
    const urls = request.urls.slice(0, request.sampleSize || request.urls.length);

    const result: SimulationResult = {
        id: simId,
        status: 'running',
        totalUrls: urls.length,
        processedUrls: 0,
        results: [],
        summary: {
            urlsWouldBeNoindexed: 0,
            urlsWouldBeIndexed: 0,
            tierChanges: {
                tier_1_critical: 0,
                tier_2_important: 0,
                tier_3_standard: 0,
                tier_4_supplemental: 0,
                tier_5_excluded: 0,
            },
            crawlTierChanges: {
                crawl_critical: 0,
                crawl_priority: 0,
                crawl_standard: 0,
                crawl_background: 0,
                crawl_never: 0,
            },
            estimatedCrawlBudgetImpact: 0,
            estimatedIndexSizeImpact: 0,
        },
        conflicts: [],
        warnings: [],
        startedAt: new Date().toISOString(),
    };

    // Store simulation in DB
    await query(`
        INSERT INTO seo_governance_simulations (id, name, simulation_config, status, created_by)
        VALUES ($1, $2, $3, 'running', $4)
    `, [simId, 'Simulation', JSON.stringify(request), createdBy]);

    try {
        for (const url of urls) {
            const currentDecision = request.includeCurrentState
                ? await getCurrentDecision(url)
                : undefined;

            // Temporarily apply new rules
            const simulatedDecision = await computeGovernanceDecision(url, {
                qualityScore: 60, // Default for simulation
            });

            // Compare changes
            const changes: Array<{ field: string; oldValue: unknown; newValue: unknown; impact: 'critical' | 'high' | 'medium' | 'low' }> = [];

            if (currentDecision) {
                if (currentDecision.indexDecision.tier !== simulatedDecision.indexDecision.tier) {
                    changes.push({
                        field: 'index_tier',
                        oldValue: currentDecision.indexDecision.tier,
                        newValue: simulatedDecision.indexDecision.tier,
                        impact: simulatedDecision.indexDecision.tier === 'tier_5_excluded' ? 'critical' : 'high',
                    });
                }
            }

            result.results.push({
                url,
                currentDecision,
                simulatedDecision,
                changes,
            });

            // Update summary
            result.summary.tierChanges[simulatedDecision.indexDecision.tier]++;
            result.summary.crawlTierChanges[simulatedDecision.crawlDecision.tier]++;

            if (simulatedDecision.indexDecision.tier === 'tier_5_excluded') {
                result.summary.urlsWouldBeNoindexed++;
            } else {
                result.summary.urlsWouldBeIndexed++;
            }

            result.processedUrls++;
        }

        result.status = 'completed';
        result.completedAt = new Date().toISOString();

        // Update DB
        await query(`
            UPDATE seo_governance_simulations
            SET status = 'completed',
                total_urls = $2,
                processed_urls = $3,
                summary = $4,
                conflicts = $5,
                warnings = $6,
                completed_at = NOW()
            WHERE id = $1
        `, [simId, result.totalUrls, result.processedUrls, JSON.stringify(result.summary), JSON.stringify(result.conflicts), result.warnings]);

    } catch (error) {
        result.status = 'failed';
        await query(`
            UPDATE seo_governance_simulations
            SET status = 'failed'
            WHERE id = $1
        `, [simId]);
    }

    return result;
}

async function getCurrentDecision(url: string): Promise<GovernanceDecision | undefined> {
    const { rows } = await query(`
        SELECT * FROM seo_governance_decisions WHERE url = $1
    `, [url]);

    if (!rows[0]) return undefined;

    // Parse back to GovernanceDecision shape
    return {
        url: rows[0].url,
        procedureSlug: rows[0].procedure_slug,
        locationSlug: rows[0].location_slug,
        locale: rows[0].locale,
        indexDecision: {
            tier: rows[0].index_tier,
            robotsDirective: rows[0].robots_directive,
            reason: rows[0].index_reason,
            overridden: rows[0].index_overridden,
        },
        crawlDecision: {
            tier: rows[0].crawl_tier,
            frequency: rows[0].crawl_frequency,
            budgetPriority: rows[0].crawl_budget_priority,
            reason: rows[0].crawl_reason,
        },
        sitemapDecision: {
            include: rows[0].sitemap_include,
            priority: rows[0].sitemap_priority,
            changefreq: rows[0].sitemap_changefreq,
            reason: rows[0].sitemap_reason,
        },
        canonicalDecision: {
            url: rows[0].canonical_url,
            selfReferencing: rows[0].canonical_self_referencing,
            reason: rows[0].canonical_reason,
        },
        appliedRules: JSON.parse(rows[0].applied_rules),
        conflicts: JSON.parse(rows[0].conflicts),
        warnings: rows[0].warnings,
        computedAt: rows[0].computed_at,
    } as GovernanceDecision;
}

// ============================================================================
// BATCH OPERATIONS
// ============================================================================

export async function batchApplyGovernance(
    request: BatchGovernanceRequest,
    actorUserId: number,
    dryRun: boolean
): Promise<BatchGovernanceResponse> {
    const results: BatchGovernanceResponse['results'] = [];
    let changed = 0;
    let errors = 0;

    const urls = request.urls || [];

    for (const url of urls) {
        try {
            const decision = await computeGovernanceDecision(url);

            if (!dryRun) {
                await storeGovernanceDecision(decision);
            }

            results.push({
                url,
                success: true,
                newTier: decision.indexDecision.tier,
            });
            changed++;
        } catch (error) {
            results.push({
                url,
                success: false,
                error: error instanceof Error ? error.message : String(error),
            });
            errors++;
        }
    }

    // Log audit
    await logGovernanceAction({
        action: 'rule_executed',
        actor: { userId: actorUserId, email: '', ip: '' },
        target: { type: 'batch', id: 'batch-governance' },
        reason: request.reason,
        dryRun,
        affectedUrls: changed,
    });

    return {
        processed: urls.length,
        changed,
        errors,
        results,
    };
}

// ============================================================================
// AUDIT LOGGING
// ============================================================================

async function logGovernanceAction(log: Partial<GovernanceAuditLog>): Promise<void> {
    await query(`
        INSERT INTO seo_governance_audit_log (
            action, actor_user_id, target_type, target_id, reason,
            dry_run, affected_urls, timestamp
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
    `, [
        log.action,
        log.actor?.userId,
        log.target?.type,
        log.target?.id,
        log.reason,
        log.dryRun ?? false,
        log.affectedUrls ?? 0,
    ]);
}

// ============================================================================
// EMERGENCY CONTROLS
// ============================================================================

export async function createEmergencyControl(
    control: Omit<EmergencyControl, 'id' | 'status' | 'created_at'>,
    requestedBy: number
): Promise<EmergencyControl> {
    const { rows } = await query<EmergencyControl>(`
        INSERT INTO seo_emergency_controls (
            control_type, name, description, scope_urls, scope_patterns, scope_all_urls,
            action_noindex, action_nofollow, action_block_crawl, action_force_canonical,
            requires_approval, approvers, requested_by, auto_expire_hours
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *
    `, [
        control.type,
        control.name,
        control.description,
        control.scope.urls || [],
        control.scope.patterns || [],
        control.scope.allUrls || false,
        control.action.noindex || false,
        control.action.nofollow || false,
        control.action.blockCrawl || false,
        control.action.forceCanonical,
        control.requiresApproval ?? true,
        control.approvers || [],
        requestedBy,
        control.autoExpireHours || 24,
    ]);

    log.warn('Emergency control created', {
        controlId: rows[0].id,
        type: control.type,
        requestedBy,
    });

    return rows[0];
}

export async function activateEmergencyControl(
    controlId: string,
    approvedBy: number
): Promise<void> {
    await query(`
        UPDATE seo_emergency_controls
        SET status = 'active',
            approved_by = $2,
            approved_at = NOW(),
            activated_at = NOW(),
            expires_at = NOW() + (auto_expire_hours || 24) * INTERVAL '1 hour'
        WHERE id = $1
    `, [controlId, approvedBy]);

    log.warn('Emergency control activated', { controlId, approvedBy });

    // Log to audit
    await logGovernanceAction({
        action: 'emergency_deindex',
        actor: { userId: approvedBy, email: '', ip: '' },
        target: { type: 'batch', id: controlId },
        reason: 'Emergency control activated',
        dryRun: false,
        affectedUrls: 0,
    });
}

export async function cancelEmergencyControl(
    controlId: string,
    cancelledBy: number,
    reason: string
): Promise<void> {
    await query(`
        UPDATE seo_emergency_controls
        SET status = 'cancelled',
            cancelled_at = NOW(),
            cancelled_by = $2,
            cancellation_reason = $3
        WHERE id = $1
    `, [controlId, cancelledBy, reason]);

    log.info('Emergency control cancelled', { controlId, cancelledBy, reason });
}

// ============================================================================
// STATS & MONITORING
// ============================================================================

export async function getGovernanceStats(): Promise<{
    totalDecisions: number;
    byTier: Record<IndexTier, number>;
    activeRules: number;
    unresolvedConflicts: number;
    activeEmergencies: number;
    expiredDecisions: number;
}> {
    const { rows } = await query<{
        total_decisions: number;
        tier_1: number;
        tier_2: number;
        tier_3: number;
        tier_4: number;
        tier_5: number;
        active_rules: number;
        unresolved_conflicts: number;
        active_emergencies: number;
        expired_decisions: number;
    }>(`
        SELECT
            (SELECT COUNT(*) FROM seo_governance_decisions) as total_decisions,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE index_tier = 'tier_1_critical') as tier_1,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE index_tier = 'tier_2_important') as tier_2,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE index_tier = 'tier_3_standard') as tier_3,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE index_tier = 'tier_4_supplemental') as tier_4,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE index_tier = 'tier_5_excluded') as tier_5,
            (SELECT COUNT(*) FROM seo_governance_active_rules) as active_rules,
            (SELECT COUNT(*) FROM seo_governance_conflicts WHERE resolved_at IS NULL) as unresolved_conflicts,
            (SELECT COUNT(*) FROM seo_emergency_controls WHERE status = 'active') as active_emergencies,
            (SELECT COUNT(*) FROM seo_governance_decisions WHERE expires_at < NOW()) as expired_decisions
    `);

    const row = rows[0];

    return {
        totalDecisions: row.total_decisions,
        byTier: {
            tier_1_critical: row.tier_1,
            tier_2_important: row.tier_2,
            tier_3_standard: row.tier_3,
            tier_4_supplemental: row.tier_4,
            tier_5_excluded: row.tier_5,
        },
        activeRules: row.active_rules,
        unresolvedConflicts: row.unresolved_conflicts,
        activeEmergencies: row.active_emergencies,
        expiredDecisions: row.expired_decisions,
    };
}
