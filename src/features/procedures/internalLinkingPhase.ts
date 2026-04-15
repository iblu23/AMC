export interface ProcedureAiInternalLinkingInput {
    coreTopic: string;
    primaryHubPageUrl?: string;
    supportingHubPageUrls?: string[];
    relatedProcedureSeeds?: string[];
    clusterSubtopics?: string[];
    brandTerms?: string[];
    localeBasePath?: string;
    maxSpokesPerHub?: number;
    targetLinkDensityPer1000Words?: number;
}

export interface InternalLinkReference {
    from: string;
    to: string;
    anchorText: string;
    anchorType: 'brand' | 'exact-match' | 'semantic';
    linkType: 'contextual' | 'navigational';
    follow: 'dofollow' | 'nofollow';
    rationale: string;
}

export interface InternalLinkHubPage {
    title: string;
    url: string;
    role: 'primary' | 'supporting';
    primaryKeyword: string;
    supportingKeywords: string[];
    maxSpokes: number;
}

export interface InternalLinkRelatedProcedure {
    title: string;
    purpose: string;
    outline: string[];
    hubPageUrl: string;
    internalLinkingPlan: InternalLinkReference[];
    recommendedAnchorTexts: string[];
    seoRationale: string;
}

export interface InternalLinkClusterArticle {
    workingTitle: string;
    outline: string[];
    primaryKeyword: string;
    estimatedWordCount: number;
    inboundInternalLinks: InternalLinkReference[];
    outboundInternalLinks: InternalLinkReference[];
    metaDescription: string;
}

export interface InternalLinkingSchema {
    anchorTextTaxonomy: {
        brand: string[];
        exactMatch: string[];
        semantic: string[];
    };
    hubPageUrls: string[];
    maxSpokesPerHub: number;
    targetLinkDensity: {
        linksPer1000Words: number;
        minInboundLinksPerPage: number;
        minOutboundLinksPerPage: number;
    };
    navigationalLinkingRules: string[];
    contextualLinkingRules: string[];
    followPolicy: {
        default: 'dofollow';
        exceptions: string[];
    };
}

export interface InternalLinkValidationRules {
    noOrphanPages: {
        rule: string;
        minimumInboundLinks: number;
    };
    noBrokenInternalLinks: {
        rule: string;
        validationMethod: string;
    };
    balancedLinkDistribution: {
        rule: string;
        maxInboundLinksPerPageVariance: number;
        maxOutboundLinksPerPageVariance: number;
    };
    additionalRules: string[];
}

export interface ProcedureAiInternalLinkingPlan {
    Phase: 'PHASE 7 — INTERNAL LINKING SYSTEM';
    CoreTopic: string;
    HubPages: InternalLinkHubPage[];
    RelatedProcedures: InternalLinkRelatedProcedure[];
    ClusterArticles: InternalLinkClusterArticle[];
    LinkingSchema: InternalLinkingSchema;
    ValidationRules: InternalLinkValidationRules;
    Rationale: string[];
}

function toText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function toStringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.map((entry) => toText(entry)).filter(Boolean) : [];
}

function slugify(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
}

function uniqueStrings(values: string[]): string[] {
    return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function normalizeRelativeUrlPath(value: string, fallback: string): string {
    const trimmed = toText(value);
    if (!trimmed) {
        return fallback;
    }

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            return parsed.pathname || fallback;
        } catch {
            return fallback;
        }
    }

    if (trimmed.startsWith('/')) {
        return trimmed;
    }

    return `/${trimmed.replace(/^\/+/, '')}`;
}

function buildDefaultPrimaryHubPath(input: ProcedureAiInternalLinkingInput): string {
    const topicSlug = slugify(input.coreTopic || 'core-topic') || 'core-topic';
    const localeBasePath = toText(input.localeBasePath).replace(/\/+$/g, '');
    const normalizedBase = localeBasePath ? `/${localeBasePath.replace(/^\/+/, '')}` : '';
    return `${normalizedBase}/procedures/${topicSlug}`;
}

function pickSeed(values: string[], fallback: string, index: number): string {
    return values[index] || fallback;
}

function buildExactAnchor(topic: string, suffix?: string): string {
    return suffix ? `${topic} ${suffix}` : topic;
}

function buildSemanticAnchor(topic: string, suffix: string): string {
    return `${suffix} for ${topic}`;
}

function normalizeLinkReference(
    value: unknown,
    fallback: InternalLinkReference
): InternalLinkReference {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return fallback;
    }

    const entry = value as Record<string, unknown>;
    const anchorType = toText(entry.anchorType);
    const linkType = toText(entry.linkType);
    const follow = toText(entry.follow);

    return {
        from: normalizeRelativeUrlPath(toText(entry.from), fallback.from),
        to: normalizeRelativeUrlPath(toText(entry.to), fallback.to),
        anchorText: toText(entry.anchorText) || fallback.anchorText,
        anchorType:
            anchorType === 'brand' || anchorType === 'exact-match' || anchorType === 'semantic'
                ? anchorType
                : fallback.anchorType,
        linkType:
            linkType === 'contextual' || linkType === 'navigational' ? linkType : fallback.linkType,
        follow: follow === 'nofollow' ? 'nofollow' : 'dofollow',
        rationale: toText(entry.rationale) || fallback.rationale,
    };
}

function buildFallbackHubPages(input: ProcedureAiInternalLinkingInput): InternalLinkHubPage[] {
    const primaryUrl = normalizeRelativeUrlPath(
        input.primaryHubPageUrl || '',
        buildDefaultPrimaryHubPath(input)
    );
    const supportingUrls = uniqueStrings(
        (input.supportingHubPageUrls ?? []).map((value) => normalizeRelativeUrlPath(value, ''))
    ).filter(Boolean);
    const maxSpokes = Math.max(4, Math.min(input.maxSpokesPerHub ?? 8, 20));

    return [
        {
            title: `${input.coreTopic} hub`,
            url: primaryUrl,
            role: 'primary',
            primaryKeyword: input.coreTopic,
            supportingKeywords: uniqueStrings([
                `${input.coreTopic} guide`,
                `${input.coreTopic} planning`,
                `${input.coreTopic} recovery`,
            ]),
            maxSpokes,
        },
        ...supportingUrls.slice(0, 2).map((url, index) => ({
            title: `${input.coreTopic} support hub ${index + 1}`,
            url,
            role: 'supporting' as const,
            primaryKeyword: `${input.coreTopic} resources`,
            supportingKeywords: uniqueStrings([
                `${input.coreTopic} checklist`,
                `${input.coreTopic} workflow`,
            ]),
            maxSpokes,
        })),
    ];
}

function buildFallbackRelatedProcedures(
    input: ProcedureAiInternalLinkingInput,
    primaryHubUrl: string
): InternalLinkRelatedProcedure[] {
    const seeds = uniqueStrings(input.relatedProcedureSeeds ?? []);
    const defaults = [
        `${input.coreTopic} consultation workflow`,
        `${input.coreTopic} preparation checklist`,
        `${input.coreTopic} recovery timeline guide`,
        `${input.coreTopic} candidacy and safety overview`,
    ];

    return new Array(4)
        .fill(null)
        .map((_, index) => {
            const title = pickSeed(seeds, defaults[index]!, index);
            const pageUrl = `/procedures/${slugify(title)}`;
            const recommendedAnchorTexts = uniqueStrings([
                buildExactAnchor(
                    input.coreTopic,
                    index === 0
                        ? 'workflow'
                        : index === 1
                          ? 'checklist'
                          : index === 2
                            ? 'recovery guide'
                            : 'safety guide'
                ),
                buildSemanticAnchor(
                    input.coreTopic,
                    index === 0
                        ? 'consultation planning'
                        : index === 1
                          ? 'preparation checklist'
                          : index === 2
                            ? 'aftercare timeline'
                            : 'patient suitability guide'
                ),
                `${input.coreTopic} by ${pickSeed(input.brandTerms ?? [], 'the clinic', 0)}`,
            ]);
            const internalLinkingPlan: InternalLinkReference[] = [
                {
                    from: primaryHubUrl,
                    to: pageUrl,
                    anchorText: recommendedAnchorTexts[0]!,
                    anchorType: 'exact-match',
                    linkType: 'contextual',
                    follow: 'dofollow',
                    rationale:
                        'Strengthens hub-to-spoke topical relevance and distributes authority to a decision-support page.',
                },
                {
                    from: pageUrl,
                    to: primaryHubUrl,
                    anchorText: input.coreTopic,
                    anchorType: 'exact-match',
                    linkType: 'navigational',
                    follow: 'dofollow',
                    rationale: 'Returns supporting intent back to the primary commercial hub.',
                },
            ];

            return {
                title,
                purpose:
                    index === 0
                        ? `Clarifies the operational path around ${input.coreTopic}, helping users understand consultation, qualification, and decision milestones before booking.`
                        : index === 1
                          ? `Turns preparation steps for ${input.coreTopic} into a practical checklist that supports readiness and reduces avoidable drop-off.`
                          : index === 2
                            ? `Explains the likely recovery and follow-up flow around ${input.coreTopic} so users can plan with more confidence.`
                            : `Addresses candidacy, safety, and expectation-setting around ${input.coreTopic} to strengthen trust-led intent matching.`,
                outline:
                    index === 0
                        ? [
                              'Consultation steps',
                              'Qualification criteria',
                              'Decision checkpoints',
                              'Booking handoff',
                          ]
                        : index === 1
                          ? [
                                'Preparation timeline',
                                'Medical questions to discuss',
                                'Practical checklist',
                                'Day-of-page links',
                            ]
                          : index === 2
                            ? [
                                  'Recovery phases',
                                  'Follow-up milestones',
                                  'Activity planning',
                                  'When to contact the clinic',
                              ]
                            : [
                                  'Who this page serves',
                                  'Safety considerations',
                                  'Questions for consultation',
                                  'Related treatment pathways',
                              ],
                hubPageUrl: primaryHubUrl,
                internalLinkingPlan,
                recommendedAnchorTexts,
                seoRationale:
                    'This spoke captures adjacent search intent, broadens topical coverage, and creates a tighter relevance loop back to the core hub page without keyword cannibalization.',
            };
        })
        .slice(0, 4);
}

function buildFallbackClusterArticles(
    input: ProcedureAiInternalLinkingInput,
    primaryHubUrl: string,
    relatedProcedures: InternalLinkRelatedProcedure[]
): InternalLinkClusterArticle[] {
    const subtopics = uniqueStrings(input.clusterSubtopics ?? []);
    const defaults = [
        `How to prepare questions before ${input.coreTopic}`,
        `${input.coreTopic} recovery planning by week`,
        `What to compare during a ${input.coreTopic} consultation`,
        `${input.coreTopic} candidacy factors explained`,
        `A practical packing and logistics checklist for ${input.coreTopic}`,
        `How to evaluate timing for ${input.coreTopic}`,
    ];

    return new Array(6).fill(null).map((_, index) => {
        const workingTitle = pickSeed(subtopics, defaults[index]!, index);
        const articleUrl = `/blog/${slugify(workingTitle)}`;
        const primaryKeyword =
            index === 0
                ? `${input.coreTopic} questions`
                : index === 1
                  ? `${input.coreTopic} recovery timeline`
                  : index === 2
                    ? `${input.coreTopic} consultation guide`
                    : index === 3
                      ? `${input.coreTopic} candidacy`
                      : index === 4
                        ? `${input.coreTopic} checklist`
                        : `${input.coreTopic} planning`;
        const relatedProcedure = relatedProcedures[index % relatedProcedures.length]!;

        return {
            workingTitle,
            outline:
                index === 0
                    ? [
                          'Questions to ask',
                          'Decision priorities',
                          'What to record',
                          'Next-step links',
                      ]
                    : index === 1
                      ? [
                            'Early recovery',
                            'Follow-up milestones',
                            'Planning work and travel',
                            'Related support pages',
                        ]
                      : index === 2
                        ? [
                              'How to compare options',
                              'Notes to bring',
                              'Red flags to clarify',
                              'Hub handoff',
                          ]
                        : index === 3
                          ? [
                                'Eligibility themes',
                                'Medical considerations',
                                'Expectation-setting',
                                'Consultation prompts',
                            ]
                          : index === 4
                            ? [
                                  'Preparation logistics',
                                  'Documents and planning',
                                  'Checklist format',
                                  'Where to continue',
                              ]
                            : [
                                  'Choosing timing',
                                  'Planning around recovery',
                                  'Support resources',
                                  'Related content',
                              ],
            primaryKeyword,
            estimatedWordCount: 1200 + index * 100,
            inboundInternalLinks: [
                {
                    from: primaryHubUrl,
                    to: articleUrl,
                    anchorText: buildSemanticAnchor(input.coreTopic, primaryKeyword),
                    anchorType: 'semantic',
                    linkType: 'contextual',
                    follow: 'dofollow',
                    rationale: 'Targets adjacent informational intent from the commercial hub.',
                },
                {
                    from: relatedProcedure.hubPageUrl,
                    to: articleUrl,
                    anchorText: workingTitle,
                    anchorType: 'semantic',
                    linkType: 'contextual',
                    follow: 'dofollow',
                    rationale:
                        'Supports topic depth and reinforces the spoke path from practical guide to article detail.',
                },
            ],
            outboundInternalLinks: [
                {
                    from: articleUrl,
                    to: primaryHubUrl,
                    anchorText: input.coreTopic,
                    anchorType: 'exact-match',
                    linkType: 'contextual',
                    follow: 'dofollow',
                    rationale:
                        'Pushes informational readers back to the primary hub for conversion-focused next steps.',
                },
                {
                    from: articleUrl,
                    to: `/procedures/${slugify(relatedProcedure.title)}`,
                    anchorText: relatedProcedure.recommendedAnchorTexts[1]!,
                    anchorType: 'semantic',
                    linkType: 'contextual',
                    follow: 'dofollow',
                    rationale:
                        'Routes readers into the most relevant supporting procedure or guide page.',
                },
            ],
            metaDescription: `A practical guide to ${primaryKeyword} with clear next-step links to ${input.coreTopic} resources and supporting pages.`,
        };
    });
}

export function normalizeProcedureInternalLinkingPlan(
    rawPlan: unknown,
    input: ProcedureAiInternalLinkingInput
): ProcedureAiInternalLinkingPlan {
    const fallbackHubPages = buildFallbackHubPages(input);
    const primaryHubUrl = fallbackHubPages[0]?.url || buildDefaultPrimaryHubPath(input);
    const fallbackRelatedProcedures = buildFallbackRelatedProcedures(input, primaryHubUrl).slice(
        0,
        4
    );
    const fallbackClusterArticles = buildFallbackClusterArticles(
        input,
        primaryHubUrl,
        fallbackRelatedProcedures
    );

    const source =
        typeof rawPlan === 'object' && rawPlan !== null && !Array.isArray(rawPlan)
            ? (rawPlan as Record<string, unknown>)
            : {};

    const hubPagesRaw = Array.isArray(source.HubPages) ? source.HubPages : [];
    const hubPages =
        hubPagesRaw.length > 0
            ? hubPagesRaw
                  .map((entry, index) => {
                      const fallback =
                          fallbackHubPages[Math.min(index, fallbackHubPages.length - 1)]!;
                      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
                          return fallback;
                      }
                      const item = entry as Record<string, unknown>;
                      return {
                          title: toText(item.title) || fallback.title,
                          url: normalizeRelativeUrlPath(toText(item.url), fallback.url),
                          role: toText(item.role) === 'supporting' ? 'supporting' : fallback.role,
                          primaryKeyword: toText(item.primaryKeyword) || fallback.primaryKeyword,
                          supportingKeywords: uniqueStrings([
                              ...toStringArray(item.supportingKeywords),
                              ...fallback.supportingKeywords,
                          ]).slice(0, 8),
                          maxSpokes: Number.isFinite(Number(item.maxSpokes))
                              ? Math.max(4, Math.min(Number(item.maxSpokes), 20))
                              : fallback.maxSpokes,
                      };
                  })
                  .slice(0, 3)
            : fallbackHubPages;

    const normalizedPrimaryHubUrl = hubPages[0]?.url || primaryHubUrl;

    const relatedProceduresRaw = Array.isArray(source.RelatedProcedures)
        ? source.RelatedProcedures
        : [];
    const relatedProcedures =
        relatedProceduresRaw.length > 0
            ? relatedProceduresRaw
                  .map((entry, index) => {
                      const fallback =
                          fallbackRelatedProcedures[
                              Math.min(index, fallbackRelatedProcedures.length - 1)
                          ]!;
                      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
                          return fallback;
                      }
                      const item = entry as Record<string, unknown>;
                      const recommendedAnchorTexts = uniqueStrings([
                          ...toStringArray(item.recommendedAnchorTexts),
                          ...fallback.recommendedAnchorTexts,
                      ]).slice(0, 6);
                      const internalLinkingPlan = Array.isArray(item.internalLinkingPlan)
                          ? item.internalLinkingPlan
                                .map((link, linkIndex) =>
                                    normalizeLinkReference(
                                        link,
                                        fallback.internalLinkingPlan[
                                            Math.min(
                                                linkIndex,
                                                fallback.internalLinkingPlan.length - 1
                                            )
                                        ]!
                                    )
                                )
                                .slice(0, 8)
                          : fallback.internalLinkingPlan;
                      return {
                          title: toText(item.title) || fallback.title,
                          purpose: toText(item.purpose) || fallback.purpose,
                          outline: uniqueStrings([
                              ...toStringArray(item.outline),
                              ...fallback.outline,
                          ]).slice(0, 8),
                          hubPageUrl: normalizeRelativeUrlPath(
                              toText(item.hubPageUrl),
                              normalizedPrimaryHubUrl
                          ),
                          internalLinkingPlan,
                          recommendedAnchorTexts,
                          seoRationale: toText(item.seoRationale) || fallback.seoRationale,
                      };
                  })
                  .slice(0, 4)
            : fallbackRelatedProcedures;

    while (relatedProcedures.length < 2) {
        relatedProcedures.push(fallbackRelatedProcedures[relatedProcedures.length]!);
    }

    const clusterArticlesRaw = Array.isArray(source.ClusterArticles) ? source.ClusterArticles : [];
    const clusterArticles =
        clusterArticlesRaw.length > 0
            ? clusterArticlesRaw
                  .map((entry, index) => {
                      const fallback =
                          fallbackClusterArticles[
                              Math.min(index, fallbackClusterArticles.length - 1)
                          ]!;
                      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
                          return fallback;
                      }
                      const item = entry as Record<string, unknown>;
                      const inboundInternalLinks = Array.isArray(item.inboundInternalLinks)
                          ? item.inboundInternalLinks
                                .map((link, linkIndex) =>
                                    normalizeLinkReference(
                                        link,
                                        fallback.inboundInternalLinks[
                                            Math.min(
                                                linkIndex,
                                                fallback.inboundInternalLinks.length - 1
                                            )
                                        ]!
                                    )
                                )
                                .slice(0, 8)
                          : fallback.inboundInternalLinks;
                      const outboundInternalLinks = Array.isArray(item.outboundInternalLinks)
                          ? item.outboundInternalLinks
                                .map((link, linkIndex) =>
                                    normalizeLinkReference(
                                        link,
                                        fallback.outboundInternalLinks[
                                            Math.min(
                                                linkIndex,
                                                fallback.outboundInternalLinks.length - 1
                                            )
                                        ]!
                                    )
                                )
                                .slice(0, 8)
                          : fallback.outboundInternalLinks;
                      return {
                          workingTitle: toText(item.workingTitle) || fallback.workingTitle,
                          outline: uniqueStrings([
                              ...toStringArray(item.outline),
                              ...fallback.outline,
                          ]).slice(0, 8),
                          primaryKeyword: toText(item.primaryKeyword) || fallback.primaryKeyword,
                          estimatedWordCount: Number.isFinite(Number(item.estimatedWordCount))
                              ? Math.max(800, Math.min(Number(item.estimatedWordCount), 3000))
                              : fallback.estimatedWordCount,
                          inboundInternalLinks,
                          outboundInternalLinks,
                          metaDescription: toText(item.metaDescription) || fallback.metaDescription,
                      };
                  })
                  .slice(0, 12)
            : fallbackClusterArticles;

    while (clusterArticles.length < 6) {
        clusterArticles.push(fallbackClusterArticles[clusterArticles.length]!);
    }

    const brandTerms = uniqueStrings([...(input.brandTerms ?? []), 'the clinic', 'our team']).slice(
        0,
        6
    );
    const exactMatchAnchors = uniqueStrings([
        input.coreTopic,
        buildExactAnchor(input.coreTopic, 'guide'),
        buildExactAnchor(input.coreTopic, 'recovery guide'),
    ]).slice(0, 6);
    const semanticAnchors = uniqueStrings([
        buildSemanticAnchor(input.coreTopic, 'preparation checklist'),
        buildSemanticAnchor(input.coreTopic, 'consultation guide'),
        buildSemanticAnchor(input.coreTopic, 'recovery planning'),
    ]).slice(0, 6);
    const maxSpokesPerHub = Math.max(4, Math.min(input.maxSpokesPerHub ?? 8, 20));
    const targetLinkDensityPer1000Words = Math.max(
        2,
        Math.min(input.targetLinkDensityPer1000Words ?? 5, 20)
    );

    return {
        Phase: 'PHASE 7 — INTERNAL LINKING SYSTEM',
        CoreTopic: toText(source.CoreTopic) || input.coreTopic,
        HubPages: hubPages,
        RelatedProcedures: relatedProcedures,
        ClusterArticles: clusterArticles,
        LinkingSchema: {
            anchorTextTaxonomy: {
                brand: brandTerms,
                exactMatch: exactMatchAnchors,
                semantic: semanticAnchors,
            },
            hubPageUrls: uniqueStrings(hubPages.map((page) => page.url)),
            maxSpokesPerHub,
            targetLinkDensity: {
                linksPer1000Words: targetLinkDensityPer1000Words,
                minInboundLinksPerPage: 2,
                minOutboundLinksPerPage: 2,
            },
            navigationalLinkingRules: [
                'Use navigational links in hub summaries, related-resource blocks, and breadcrumb-adjacent modules only.',
                'Keep navigational links limited to primary commercial hubs and one adjacent support hub.',
            ],
            contextualLinkingRules: [
                'Place contextual links inside explanatory paragraphs where the destination directly resolves the next user question.',
                'Use one exact-match anchor at most once per page; fill remaining links with semantic or brand-led anchors.',
                'Prioritize links from informational articles back to the primary hub and the most relevant supporting spoke.',
            ],
            followPolicy: {
                default: 'dofollow',
                exceptions: [
                    'Use nofollow only for login-gated, utility, faceted, or parameterized internal URLs that should not accumulate equity.',
                ],
            },
        },
        ValidationRules: {
            noOrphanPages: {
                rule: 'Every hub, related procedure, and cluster article must have at least two inbound internal links from within the cluster.',
                minimumInboundLinks: 2,
            },
            noBrokenInternalLinks: {
                rule: 'All referenced internal URLs must resolve to a canonical 200-status destination before publish.',
                validationMethod:
                    'Run a pre-publish crawler against all hub, spoke, and cluster URLs and fail any non-200 or redirected chain over one hop.',
            },
            balancedLinkDistribution: {
                rule: 'Keep inbound and outbound links distributed so no single spoke absorbs disproportionate cluster authority.',
                maxInboundLinksPerPageVariance: 2,
                maxOutboundLinksPerPageVariance: 2,
            },
            additionalRules: [
                'No page may exist without at least one contextual link and one navigational link path to a hub.',
                'Anchor text ratios across the cluster should stay weighted toward semantic anchors, then exact-match, then brand anchors.',
                'Avoid linking the same destination more than twice from the same page unless required for UX or compliance.',
            ],
        },
        Rationale: uniqueStrings([
            ...toStringArray(source.Rationale),
            'The hub-and-spoke layout concentrates authority on the core topic while still covering adjacent informational intent.',
            'Supporting procedure pages capture mid-funnel workflow and checklist intent that often precedes conversion-oriented visits.',
            'The blog cluster broadens semantic coverage and creates recurring contextual paths back to the core commercial hub.',
        ]).slice(0, 8),
    };
}
