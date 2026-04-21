"""
growth/seo_engine.py
System 9  (SEO Intelligence Engine)
System 14 (Structured Data & Rich Snippet Engine)
System 15 (Internal Linking Graph Optimizer)

Structured Data generation/validation, semantic internal linking with
PageRank-inspired equity flow, and content-level SEO optimization.

Extracted from AMC_LangChain.py — all SEO Intelligence Engine logic blocks,
descriptions, output schemas, sub-agent definitions, and the full
Structured Data & Internal Linking subsystems.
"""

from __future__ import annotations

import hashlib
import json
import logging
import math
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from core.utils import (
    SubAgentAssignmentRecord,
    _get_correlation_id,
    _iso_now,
    logger,
)

# ===================================================================
# 9. SEO Intelligence Engine — Description & Schema
# ===================================================================

_SEO_ENGINE_DESCRIPTION = """\
Transform AMC into the dominant luxury medical authority across Polish,
German, and English-speaking search surfaces - classic SERPs and AI answer
engines alike - through procedure-led, physician-led, and corridor-aware
optimization calibrated to YMYL medical standards.

Target Profile (p75, 90-day rolling):
  - Top-3 share of voice on commercial-intent procedure + city clusters  > 55%
  - AI Overview / Perplexity / ChatGPT citation rate on tracked queries  > 40%
  - Featured Snippet ownership across informational procedure queries    > 30%
  - Local Pack presence on "<procedure> <PL city>" and corridor queries  > 80%
  - Index coverage of valid canonical URLs                               > 98%
  - Average organic CTR vs. SERP position benchmark                     +25%
  - Topical authority score (entity coverage vs. corpus)                  > 85
  - E-E-A-T signal completeness (author, reviewer, citation, update)      100%

Intent & Keyword Architecture:
  - Cluster at the intent layer, not the keyword layer: informational,
    investigational, consultation-intent, commercial-local, transactional,
    post-procedure / recovery, and travel-logistics (medical tourism).
  - Map each cluster to a canonical URL pattern:
      /wiedza/<topic>                  -> informational pillar
      /zabiegi/<procedure>             -> procedure pillar
      /zabiegi/<procedure>/<city>      -> commercial-local landing
      /chirurdzy/<surgeon-slug>        -> physician authority page
      /pacjent-miedzynarodowy/<market> -> corridor / travel hub
      /rekonwalescencja/<procedure>    -> recovery / safety education
  - Surface query-fan-out siblings (the sub-questions an LLM would ask
    internally) and answer them on-page so a single URL wins both the
    classic SERP and the AI synthesis pass.
  - Separate branded, competitor-branded, and generic demand; never
    cannibalize between procedure pillars and city landings - enforce with
    canonical hygiene and an internal-link budget per cluster.

Topical Authority & Content Graph:
  - Hub-and-spoke architecture: each procedure pillar links to every spoke
    (consultation, pricing, recovery, risks, surgeon, city, testimonials)
    and every spoke links back with descriptive, keyword-varied anchors.
  - Maintain an entity coverage matrix per pillar; flag missing entities
    (techniques, anatomy, devices, recovery phases, complications,
    accreditations) against a corpus built from top-ranking PL/DE/EN pages
    and authoritative medical references.
  - Detect and adopt orphan pages within two crawl cycles; cap orphan
    tolerance at < 1% of indexable URLs.
  - Monitor content decay: re-rank tracked URLs monthly and trigger
    refresh when position slips > 3 or CTR drops > 15% vs. rolling median.

E-E-A-T / YMYL Medical Authority:
  - Every medical page carries a visible, schema-backed author (licensed
    physician) AND a separate medical reviewer with credentials, specialty,
    license number where legally permitted, and last-review date.
  - Cite primary sources (peer-reviewed journals, PTChP / ISAPS / BAAPS
    guidelines) inline and in a `citation` schema array; never cite
    Wikipedia as authoritative.
  - Surface clinic accreditations, surgeon board certifications, and
    device clearances adjacent to the consultation CTA, not buried in the
    footer - this is both a trust signal and a ranking signal on YMYL.
  - Enforce editorial governance: publish a policy page covering medical
    accuracy, conflict of interest, advertising, and correction process;
    link it site-wide from the footer with a stable URL.
  - Comply with local medical advertising law (PL: Ustawa o dzialalnosci
    leczniczej; DE: HWG) - no before/after galleries on public pages for
    jurisdictions that forbid it; gate behind consultation intake instead.

Technical SEO Foundation:
  - One canonical per intent; resolve trailing-slash, case, and protocol
    variants at the edge with 301s; no canonical chains > 1 hop.
  - XML sitemap index split by type (pages, procedures, physicians, blog,
    images, video) with `<lastmod>` driven by real content change, not
    build time - stale lastmod values degrade crawl trust.
  - Ping IndexNow on publish/update; submit priority URLs to Google's
    Indexing API where eligible (JobPosting, BroadcastEvent - not medical
    content, but reserve the pipeline).
  - robots.txt whitelists crawlers explicitly; block faceted-search
    parameters with `Disallow` + `noindex` on generated variants.
  - Log-file analysis monthly: verify Googlebot/Bingbot hit rate on
    revenue URLs > 80%; demote or `noindex` crawl-budget sinks.
  - Mobile parity: identical content, structured data, and internal links
    across viewports (mobile-first indexing is the only indexing).

Structured Data as a Linked Graph:
  - Emit a single `@graph` per URL with `@id`-linked nodes rather than
    isolated JSON-LD blocks; a procedure page graph wires:
      MedicalClinic -> Physician -> MedicalProcedure -> Offer ->
      AggregateRating -> Review -> FAQPage -> BreadcrumbList ->
      SpeakableSpecification -> WebPage (with `mainEntity` + `about`).
  - Physician nodes carry `medicalSpecialty`, `memberOf` (medical
    societies), `alumniOf`, `hasCredential` (with `credentialCategory`),
    and `knowsLanguage` for corridor queries.
  - MedicalProcedure nodes carry `preparation`, `howPerformed`,
    `followup`, `bodyLocation`, `expectedPrognosis`, `typicalTest`, plus
    `MedicalRiskFactor` and `MedicalContraindication` where relevant.
  - Validate every deploy with Schema.org shape constraints + Rich Results
    Test; reject builds that regress eligible rich-result types.

International SEO / Medical Tourism Corridor:
  - hreflang reciprocity across pl-PL, pl (default), en, en-GB, de-DE,
    de-AT, plus `x-default` to the EN hub; self-referential tags on every
    alternate; no orphan language versions.
  - Per-market content adaptation, not translation: pricing in local
    currency, travel logistics from that market (flights to SZZ/POZ/WAW,
    transfer options), language support, and local testimonials.
  - ccTLD vs. subfolder decision locked to subfolders for authority
    consolidation; geotarget via Search Console + Bing Webmaster.
  - Corridor content hubs (e.g., /pacjent-miedzynarodowy/niemcy) link
    laterally to every procedure-city landing reachable from that market.

Answer Engine Optimization (AEO / GEO):
  - Structure every informational answer as: a 40-60 word direct answer
    in the first paragraph, a definitional sentence with the canonical
    entity, then expanded depth - this is the shape LLMs quote.
  - Add an FAQ block that mirrors real People-Also-Ask and Perplexity
    related-question fan-out; keep answers self-contained (LLMs retrieve
    by passage, not by page).
  - Maintain an entity card (semantic summary) per procedure and physician
    that LLMs can lift cleanly; align entity names with Wikidata Q-IDs
    where they exist, and pursue Wikidata entries for the clinic and
    lead surgeons (authoritative for Google Knowledge Graph + LLMs).
  - Track citation share in AI Overviews, Perplexity, ChatGPT Search, and
    Gemini; treat uncited-but-ranked as a failure mode and rewrite for
    extractability (clear attributions, quotable stats, named experts).
  - Respect `llms.txt` conventions and robots directives for AI crawlers
    (GPTBot, PerplexityBot, ClaudeBot, Google-Extended) - decide per
    surface whether to allow training vs. retrieval.

SERP Feature & Rich Result Targeting:
  - Featured Snippet: match the dominant format (paragraph / list / table)
    detected on the live SERP; answer in 40-60 words for paragraph,
    8 +/- 2 items for list, <= 9 rows for table.
  - People Also Ask: harvest the full PAA tree three levels deep and
    answer inline where topical.
  - Local Pack: GBP optimization with category precision, service-area
    definition, weekly Posts, Q&A seeding, and review velocity targets.
  - Video: YouTube chapters, transcript, VideoObject schema with `clip`
    and `seekToAction` for key-moments.
  - Image: descriptive filenames, alt text with entity context,
    ImageObject schema, and an image sitemap (respecting medical
    advertising constraints on before/after content).

Backlink & Digital PR:
  - Pursue authority links from medical societies, accreditation bodies,
    university hospitals, and editorial press - not directory spam.
  - Surgeon thought-leadership pipeline: bylined commentary, journal
    contributions, conference talks; each becomes a crawlable, linkable
    asset on the clinic domain.
  - Toxic link audit quarterly; disavow only when manually actioned or
    after clear algorithmic demotion.
  - Unlinked brand mention recovery via press monitoring on the clinic
    and lead surgeon names (including Polish diacritic variants).

Observability:
  - Rank tracking at the cluster level, not the keyword level, segmented
    by country, device, and language.
  - GSC + Bing Webmaster + CrUX piped into a warehouse; join with CRM
    consultation bookings to attribute organic revenue per cluster.
  - Weekly regression dashboard: index coverage, Core Web Vitals by URL
    group, rich-result validity, hreflang errors, AI citation share.
"""

_SEO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/zabiegi/rhinoplasty/szczecin",
    "locale": "pl-PL",
    "hreflang_cluster": {
        "pl-PL":     "/zabiegi/rhinoplasty/szczecin",
        "en":        "/en/procedures/rhinoplasty/szczecin",
        "de-DE":     "/de/eingriffe/nasenkorrektur/stettin",
        "x-default": "/en/procedures/rhinoplasty/szczecin",
    },
    "primary_intent": "commercial_local",
    "secondary_intents": ["consultation_intent", "corridor_travel"],
    "content_type": "procedure_city_landing",
    "target_keyword_clusters": [
        {
            "cluster_id":   "rhinoplasty-szczecin-commercial",
            "head_term":    "rhinoplasty szczecin",
            "intent":       "commercial_local",
            "related_terms": [
                "korekta nosa szczecin",
                "chirurg plastyczny nos szczecin",
                "private rhinoplasty consultation poland",
                "nose surgery szczecin cost",
            ],
            "search_volume":     1900,
            "keyword_difficulty":  42,
            "current_position":     6,
            "target_position":      2,
            "serp_features":      ["local_pack", "people_also_ask", "ai_overview"],
        },
        {
            "cluster_id":  "rhinoplasty-poland-corridor-de",
            "head_term":   "nasenkorrektur polen erfahrungen",
            "intent":      "investigational_corridor",
            "related_terms": [
                "nasen-op polen kosten",
                "rhinoplasty poland for german patients",
                "nasenkorrektur stettin klinik",
            ],
            "search_volume":      880,
            "keyword_difficulty":  31,
            "ai_overview_present": True,
            "target_position":      3,
        },
    ],
    "entity_coverage": {
        "score":   0.78,
        "present": [
            "septorhinoplasty", "open approach", "closed approach",
            "cartilage graft", "osteotomy", "recovery timeline",
            "surgeon board certification",
        ],
        "missing": [
            "preservation rhinoplasty",
            "ultrasonic piezo osteotomy",
            "revision rate benchmarks",
            "anesthesia protocol",
            "post-op splint duration",
        ],
        "wikidata_alignment": {
            "procedure": "Q1076956",
            "clinic":    None,
        },
    },
    "eeat_signals": {
        "author":    {"name": "dr n. med. ...", "credentials_visible": True,
                      "schema_linked": True, "license_visible": True},
        "reviewer":  {"name": "prof. ...",      "credentials_visible": True,
                      "last_reviewed": "2026-03-18"},
        "citations":          7,
        "primary_source_ratio": 0.71,
        "editorial_policy_linked": True,
        "accreditations_visible_near_cta": True,
        "ymyl_completeness_score": 0.94,
    },
    "content_optimization_score": 93,
    "content_freshness": {
        "last_substantive_update": "2026-03-18",
        "decay_risk": "low",
        "refresh_due": "2026-09-18",
    },
    "internal_linking": {
        "inbound_from_pillar":         8,
        "outbound_to_physician":       3,
        "outbound_to_recovery":        2,
        "outbound_to_corridor_hub":    1,
        "added_this_pass":            12,
        "suggested_next_pass":         5,
        "orphan":                  False,
        "anchor_diversity_score":   0.82,
    },
    "schema_graph": {
        "strategy": "single @graph with @id cross-references",
        "nodes": [
            "MedicalClinic", "Physician", "MedicalProcedure", "Offer",
            "AggregateRating", "Review", "FAQPage", "BreadcrumbList",
            "SpeakableSpecification", "WebPage",
        ],
        "rich_result_eligibility": [
            "FAQ", "Breadcrumb", "LocalBusiness", "Review snippet", "Speakable",
        ],
        "validation_status": "passing",
    },
    "serp_feature_opportunities": [
        {"feature": "featured_snippet",
         "query":  "ile trwa rekonwalescencja po rhinoplastyce",
         "format": "paragraph", "confidence": 0.81},
        {"feature": "local_pack",
         "query":  "chirurg plastyczny szczecin",
         "confidence": 0.93},
        {"feature": "ai_overview_citation",
         "query":  "rhinoplasty poland safety",
         "confidence": 0.66},
        {"feature": "people_also_ask",
         "query":  "czy rhinoplastyka boli", "confidence": 0.88},
    ],
    "ai_answer_engine_visibility": {
        "google_ai_overview": {"cited": True,  "position": 2},
        "perplexity":         {"cited": True,  "position": 3},
        "chatgpt_search":     {"cited": False, "opportunity": "high"},
        "gemini":             {"cited": True,  "position": 4},
        "citation_share_vs_competitors_90d": 0.38,
    },
    "competitor_gap_topics": [
        "Preservation rhinoplasty technique availability",
        "Piezo ultrasonic osteotomy as less-bruising alternative",
        "German-language recovery guide and WhatsApp post-op support",
        "Transparent revision-rate disclosure",
    ],
    "medical_authority_gaps": [
        "Surgeon ISAPS/ICOPLAST membership not surfaced near consultation CTA",
        "Recovery variability by age and skin type not discussed",
        "Missing named anesthesiology partner with credentials",
    ],
    "local_seo_actions": [
        "Strengthen lateral links between /zabiegi/rhinoplasty/szczecin and "
        "/pacjent-miedzynarodowy/niemcy with DE-language anchors",
        "Publish Szczecin clinic address and service-area polygon in "
        "LocalBusiness schema; reconcile with Google Business Profile",
        "Seed GBP Q&A with the five highest-volume PAA questions, answered "
        "by the lead surgeon under their own account",
    ],
    "technical_health": {
        "canonical_valid":         True,
        "hreflang_reciprocal":     True,
        "hreflang_errors":            0,
        "indexed":                 True,
        "mobile_parity":           True,
        "render_blocking_on_bot": False,
        "lastmod_accuracy":        True,
    },
    "regression_gates": {
        "min_content_optimization_score":    90,
        "max_orphan_ratio":                0.01,
        "min_index_coverage_ratio":        0.98,
        "max_hreflang_errors":                0,
        "min_ai_citation_share_90d":       0.30,
        "min_top3_share_of_voice_cluster": 0.50,
    },
}

_SEO_SUB_AGENTS = [
    "KeywordStrategist",            # Intent mapping, cluster design, fan-out
    "ContentOptimizer",             # On-page, entity enrichment, snippet shaping
    "TechnicalSEOAuditor",          # Crawl, index, canonicals, sitemaps, logs
    "BacklinkAnalyst",              # Authority graph, toxic link audit, digital PR
    "AnswerEngineOptimizer",        # AI Overviews, Perplexity, ChatGPT, Gemini
    "EntityGraphArchitect",         # Wikidata, Knowledge Graph, @id linking
    "SchemaGraphEngineer",          # Linked @graph JSON-LD, Rich Results validation
    "MultilingualSEOOrchestrator",  # hreflang, corridor content, locale routing
    "YMYLComplianceAuditor",        # Medical E-E-A-T, ad-law compliance (HWG/PL)
    "TopicalAuthorityArchitect",    # Hub-and-spoke, coverage matrix, pillar pages
    "InternalLinkPlanner",          # Link equity routing, orphan detection
    "SERPFeatureTargeter",          # PAA, snippets, local pack, video, image
    "LocalSEOManager",              # GBP, citations, service-area, reviews
    "ContentDecayMonitor",          # Freshness, refresh triggers, cannibalization
    "CompetitorIntelligenceAgent",  # SERP monitoring, content gaps, corridor rivals
    "LogFileAnalyst",               # Crawl budget, bot behavior, revenue-URL hit rate
]


# ===================================================================
# 14. Structured Data & Rich Snippet Engine
# ===================================================================

_STRUCTURED_DATA_ENGINE_DESCRIPTION = """\
Dominate SERP real estate through automated, validated structured data
injection that maximises rich result eligibility.

Capabilities:
    - Automatic JSON-LD generation for MedicalClinic, Physician,
        MedicalProcedure, FAQPage, BreadcrumbList, Review, AggregateRating,
        MedicalWebPage, LocalBusiness, and SpeakableSpecification.
    - OpenGraph and Twitter Card meta-tag generation for premium medical
        social sharing surfaces.
    - Content entity and relationship parsing to dynamically construct the
        most appropriate schema.org markup per procedure, physician, location,
        and patient-education page.
  - Google Rich Results Test compliance validation.
  - Fallback system that emits basic OpenGraph tags when structured
    data parsing fails or no entity type is detected.
    - Speakable property injection for voice-search eligibility on FAQ and
        consultation-intent surfaces.
"""

_STRUCTURED_DATA_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/zabiegi/rhinoplasty/szczecin",
    "schemas_generated": [
        {"type": "MedicalProcedure", "valid": True},
        {"type": "Physician", "valid": True},
        {"type": "MedicalClinic", "valid": True},
        {"type": "FAQPage", "question_count": 6, "valid": True},
        {"type": "BreadcrumbList", "items": 3, "valid": True},
    ],
    "opengraph": {
        "og:title": "Rhinoplasty in Szczecin | AMC",
        "og:type": "website",
        "og:image": "/images/og-rhinoplasty-szczecin.jpg",
        "og:description": "Explore surgeon-led rhinoplasty consultations in Szczecin with premium planning, safety, and aftercare guidance.",
        "og:url": "https://example.com/zabiegi/rhinoplasty/szczecin",
    },
    "twitter_card": {
        "twitter:card": "summary_large_image",
        "twitter:title": "Rhinoplasty in Szczecin | AMC",
        "twitter:description": "Private rhinoplasty consultation pathways, surgeon expertise, and recovery clarity.",
        "twitter:image": "/images/og-rhinoplasty-szczecin.jpg",
    },
    "speakable_sections": ["hero-summary", "faq-summary", "consultation-guidance"],
    "validation_errors": [],
    "fallback_used": False,
    "sub_agent_results": [],
}

_STRUCTURED_DATA_SUB_AGENTS = [
    "StructuredDataGenerator",   # Generates JSON-LD markup
    "SchemaValidator",           # Validates against Google Rich Results rules
    "OpenGraphBuilder",          # OG & Twitter Card meta generation
    "EntityExtractor",           # Content entity/relationship parsing
]


# ---------------------------------------------------------------------------
# Schema type constants
# ---------------------------------------------------------------------------

class SchemaType:
    FAQ_PAGE = "FAQPage"
    BREADCRUMB_LIST = "BreadcrumbList"
    PRODUCT = "Product"
    REVIEW = "Review"
    LOCAL_BUSINESS = "LocalBusiness"
    MEDICAL_WEB_PAGE = "MedicalWebPage"
    PHYSICIAN = "Physician"
    HOW_TO = "HowTo"
    ARTICLE = "Article"
    VIDEO_OBJECT = "VideoObject"


SUPPORTED_SCHEMA_TYPES: List[str] = [
    SchemaType.FAQ_PAGE,
    SchemaType.BREADCRUMB_LIST,
    SchemaType.PRODUCT,
    SchemaType.REVIEW,
    SchemaType.LOCAL_BUSINESS,
    SchemaType.MEDICAL_WEB_PAGE,
    SchemaType.PHYSICIAN,
    SchemaType.HOW_TO,
    SchemaType.ARTICLE,
    SchemaType.VIDEO_OBJECT,
]


# ---------------------------------------------------------------------------
# Entity detection patterns
# ---------------------------------------------------------------------------

FAQ_PATTERN = re.compile(
    r"(?:(?:pytanie|question|q)\s*[:.]?\s*(.+?))\s*"
    r"(?:(?:odpowiedź|answer|a)\s*[:.]?\s*(.+?))",
    re.IGNORECASE | re.DOTALL,
)

QA_BLOCK_PATTERN = re.compile(
    r"<(?:details|dt|h[2-4])[^>]*>\s*(.+?)\s*</(?:details|dt|h[2-4])>"
    r"\s*<(?:dd|p)[^>]*>\s*(.+?)\s*</(?:dd|p)>",
    re.IGNORECASE | re.DOTALL,
)

PRICE_PATTERN = re.compile(
    r"(?:cena|price|koszt|cost)\s*[:=]?\s*"
    r"(\d[\d\s.,]*)\s*(PLN|EUR|USD|GBP|zł|€|\$|£)?",
    re.IGNORECASE,
)

REVIEW_PATTERN = re.compile(
    r"(?:ocena|rating|review|opinia)\s*[:=]?\s*(\d(?:[.,]\d)?)\s*/?\s*(\d)?",
    re.IGNORECASE,
)

BREADCRUMB_PATTERN = re.compile(
    r'(?:breadcrumb|okruszki|nawigacja)',
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class GeneratedSchema:
    """A single generated JSON-LD block."""
    schema_type: str
    json_ld: Dict[str, Any]
    valid: bool = True
    validation_errors: List[str] = field(default_factory=list)


@dataclass
class OpenGraphTags:
    """Generated OpenGraph meta tag set."""
    title: str = ""
    og_type: str = "website"
    image: str = ""
    description: str = ""
    url: str = ""
    site_name: str = "AMC"
    locale: str = "pl_PL"

    def to_dict(self) -> Dict[str, str]:
        tags: Dict[str, str] = {}
        if self.title:
            tags["og:title"] = self.title
        tags["og:type"] = self.og_type
        if self.image:
            tags["og:image"] = self.image
        if self.description:
            tags["og:description"] = self.description
        if self.url:
            tags["og:url"] = self.url
        if self.site_name:
            tags["og:site_name"] = self.site_name
        if self.locale:
            tags["og:locale"] = self.locale
        return tags


@dataclass
class TwitterCardTags:
    """Generated Twitter Card meta tag set."""
    card_type: str = "summary_large_image"
    title: str = ""
    description: str = ""
    image: str = ""

    def to_dict(self) -> Dict[str, str]:
        tags: Dict[str, str] = {"twitter:card": self.card_type}
        if self.title:
            tags["twitter:title"] = self.title
        if self.description:
            tags["twitter:description"] = self.description
        if self.image:
            tags["twitter:image"] = self.image
        return tags


@dataclass
class StructuredDataResult:
    """Complete structured data output for a page."""
    page: str
    schemas: List[GeneratedSchema] = field(default_factory=list)
    opengraph: Optional[OpenGraphTags] = None
    twitter_card: Optional[TwitterCardTags] = None
    fallback_used: bool = False
    validation_errors: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "page": self.page,
            "schemas_generated": [
                {
                    "type": s.schema_type,
                    "valid": s.valid,
                    "validation_errors": s.validation_errors,
                    "json_ld": s.json_ld,
                }
                for s in self.schemas
            ],
            "opengraph": self.opengraph.to_dict() if self.opengraph else {},
            "twitter_card": self.twitter_card.to_dict() if self.twitter_card else {},
            "fallback_used": self.fallback_used,
            "validation_errors": self.validation_errors,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if not self.validation_errors else "WARN"
        lines = [
            f"System 14 (Structured Data):   {status}",
            f"  Page:                       {self.page}",
            f"  Schemas generated:          {len(self.schemas)}",
        ]
        for s in self.schemas:
            v = "OK" if s.valid else "INVALID"
            lines.append(f"    - {s.schema_type}: {v}")
        if self.fallback_used:
            lines.append("  Fallback OG tags:           yes")
        if self.validation_errors:
            lines.append(f"  Validation errors:          {len(self.validation_errors)}")
            for e in self.validation_errors[:5]:
                lines.append(f"    - {e}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# JSON-LD builders
# ---------------------------------------------------------------------------

def build_faq_schema(qa_pairs: List[Tuple[str, str]]) -> GeneratedSchema:
    """Build a FAQPage JSON-LD schema from question/answer pairs."""
    if not qa_pairs:
        return GeneratedSchema(
            schema_type=SchemaType.FAQ_PAGE,
            json_ld={},
            valid=False,
            validation_errors=["No Q&A pairs provided"],
        )

    main_entity = []
    for question, answer in qa_pairs:
        q = question.strip()
        a = answer.strip()
        if q and a:
            main_entity.append({
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": a,
                },
            })

    errors: List[str] = []
    if not main_entity:
        errors.append("All Q&A pairs were empty after stripping")

    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": main_entity,
    }

    return GeneratedSchema(
        schema_type=SchemaType.FAQ_PAGE,
        json_ld=json_ld,
        valid=len(errors) == 0,
        validation_errors=errors,
    )


def build_breadcrumb_schema(
    items: List[Tuple[str, str]],
) -> GeneratedSchema:
    """Build a BreadcrumbList JSON-LD schema.

    Parameters
    ----------
    items : list of (name, url) tuples
        Ordered breadcrumb trail from root to current page.
    """
    errors: List[str] = []
    if not items:
        errors.append("Breadcrumb list is empty")

    item_list = []
    for position, (name, url) in enumerate(items, start=1):
        item_list.append({
            "@type": "ListItem",
            "position": position,
            "name": name.strip(),
            "item": url.strip(),
        })

    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": item_list,
    }

    return GeneratedSchema(
        schema_type=SchemaType.BREADCRUMB_LIST,
        json_ld=json_ld,
        valid=len(errors) == 0,
        validation_errors=errors,
    )


def build_product_schema(
    name: str,
    description: str,
    *,
    price: Optional[str] = None,
    currency: str = "PLN",
    image: str = "",
    url: str = "",
    rating_value: Optional[float] = None,
    review_count: int = 0,
) -> GeneratedSchema:
    """Build a Product JSON-LD schema for a procedure/service."""
    errors: List[str] = []
    if not name:
        errors.append("Product name is required")

    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": name,
        "description": description,
    }
    if image:
        json_ld["image"] = image
    if url:
        json_ld["url"] = url

    if price is not None:
        json_ld["offers"] = {
            "@type": "Offer",
            "price": price,
            "priceCurrency": currency,
            "availability": "https://schema.org/InStock",
        }

    if rating_value is not None:
        json_ld["aggregateRating"] = {
            "@type": "AggregateRating",
            "ratingValue": str(rating_value),
            "reviewCount": str(max(review_count, 1)),
        }

    return GeneratedSchema(
        schema_type=SchemaType.PRODUCT,
        json_ld=json_ld,
        valid=len(errors) == 0,
        validation_errors=errors,
    )


def build_review_schema(
    author_name: str,
    rating_value: float,
    review_body: str,
    *,
    item_reviewed_name: str = "",
    date_published: str = "",
) -> GeneratedSchema:
    """Build a Review JSON-LD schema."""
    errors: List[str] = []
    if not author_name:
        errors.append("Review author is required")
    if not (1.0 <= rating_value <= 5.0):
        errors.append(f"Rating must be 1.0–5.0, got {rating_value}")

    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "Review",
        "author": {"@type": "Person", "name": author_name},
        "reviewRating": {
            "@type": "Rating",
            "ratingValue": str(rating_value),
            "bestRating": "5",
        },
        "reviewBody": review_body,
    }
    if item_reviewed_name:
        json_ld["itemReviewed"] = {
            "@type": "MedicalProcedure",
            "name": item_reviewed_name,
        }
    if date_published:
        json_ld["datePublished"] = date_published

    return GeneratedSchema(
        schema_type=SchemaType.REVIEW,
        json_ld=json_ld,
        valid=len(errors) == 0,
        validation_errors=errors,
    )


def build_medical_web_page_schema(
    name: str,
    description: str,
    *,
    url: str = "",
    specialty: str = "",
    speakable_css_selectors: Optional[List[str]] = None,
) -> GeneratedSchema:
    """Build a MedicalWebPage JSON-LD schema with speakable props."""
    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "MedicalWebPage",
        "name": name,
        "description": description,
    }
    if url:
        json_ld["url"] = url
    if specialty:
        json_ld["specialty"] = {
            "@type": "MedicalSpecialty",
            "name": specialty,
        }
    if speakable_css_selectors:
        json_ld["speakable"] = {
            "@type": "SpeakableSpecification",
            "cssSelector": speakable_css_selectors,
        }

    return GeneratedSchema(
        schema_type=SchemaType.MEDICAL_WEB_PAGE,
        json_ld=json_ld,
        valid=True,
    )


def build_local_business_schema(
    name: str = "AMC — Aesthetics Medical Center",
    *,
    address_locality: str = "Szczecin",
    address_country: str = "PL",
    geo_lat: float = 53.4285,
    geo_lon: float = 14.5528,
    geo_radius_km: int = 500,
    telephone: str = "",
    url: str = "",
    image: str = "",
) -> GeneratedSchema:
    """Build a LocalBusiness JSON-LD for the clinic."""
    json_ld: Dict[str, Any] = {
        "@context": "https://schema.org",
        "@type": "MedicalBusiness",
        "name": name,
        "address": {
            "@type": "PostalAddress",
            "addressLocality": address_locality,
            "addressCountry": address_country,
        },
        "geo": {
            "@type": "GeoCoordinates",
            "latitude": geo_lat,
            "longitude": geo_lon,
        },
        "areaServed": {
            "@type": "GeoCircle",
            "geoMidpoint": {
                "@type": "GeoCoordinates",
                "latitude": geo_lat,
                "longitude": geo_lon,
            },
            "geoRadius": f"{geo_radius_km} km",
        },
    }
    if telephone:
        json_ld["telephone"] = telephone
    if url:
        json_ld["url"] = url
    if image:
        json_ld["image"] = image

    return GeneratedSchema(
        schema_type=SchemaType.LOCAL_BUSINESS,
        json_ld=json_ld,
        valid=True,
    )


# ---------------------------------------------------------------------------
# Schema validation
# ---------------------------------------------------------------------------

_REQUIRED_FIELDS: Dict[str, List[str]] = {
    SchemaType.FAQ_PAGE: ["mainEntity"],
    SchemaType.BREADCRUMB_LIST: ["itemListElement"],
    SchemaType.PRODUCT: ["name"],
    SchemaType.REVIEW: ["author", "reviewRating"],
    SchemaType.MEDICAL_WEB_PAGE: ["name"],
    SchemaType.LOCAL_BUSINESS: ["name", "address"],
}


def validate_schema(schema: GeneratedSchema) -> List[str]:
    """Validate a generated schema against required-field rules.

    Returns a list of validation error strings (empty = valid).
    """
    errors: List[str] = []
    ld = schema.json_ld

    if "@context" not in ld:
        errors.append("Missing @context")
    if "@type" not in ld:
        errors.append("Missing @type")

    required = _REQUIRED_FIELDS.get(schema.schema_type, [])
    for field_name in required:
        if field_name not in ld or not ld[field_name]:
            errors.append(f"Missing or empty required field: {field_name}")

    # FAQPage-specific: each Question needs name + acceptedAnswer
    if schema.schema_type == SchemaType.FAQ_PAGE:
        for i, entity in enumerate(ld.get("mainEntity", [])):
            if not entity.get("name"):
                errors.append(f"Question {i + 1}: missing 'name'")
            answer = entity.get("acceptedAnswer", {})
            if not answer.get("text"):
                errors.append(f"Question {i + 1}: missing acceptedAnswer.text")

    # BreadcrumbList-specific: positions must be sequential
    if schema.schema_type == SchemaType.BREADCRUMB_LIST:
        items = ld.get("itemListElement", [])
        for i, item in enumerate(items):
            if item.get("position") != i + 1:
                errors.append(
                    f"BreadcrumbList item {i + 1}: position should be "
                    f"{i + 1}, got {item.get('position')}"
                )

    return errors


# ---------------------------------------------------------------------------
# Content entity extraction
# ---------------------------------------------------------------------------

def extract_qa_pairs(content: str) -> List[Tuple[str, str]]:
    """Extract question/answer pairs from page content."""
    pairs: List[Tuple[str, str]] = []

    # Try HTML-style Q&A blocks first
    for match in QA_BLOCK_PATTERN.finditer(content):
        q = re.sub(r"<[^>]+>", "", match.group(1)).strip()
        a = re.sub(r"<[^>]+>", "", match.group(2)).strip()
        if q and a:
            pairs.append((q, a))

    # Fallback to text-based Q&A
    if not pairs:
        for match in FAQ_PATTERN.finditer(content):
            q = match.group(1).strip()
            a = match.group(2).strip()
            if q and a:
                pairs.append((q, a))

    return pairs


def extract_price_info(content: str) -> Optional[Tuple[str, str]]:
    """Extract price and currency from content."""
    match = PRICE_PATTERN.search(content)
    if not match:
        return None
    price = re.sub(r"\s", "", match.group(1)).replace(",", ".")
    currency_map = {
        "PLN": "PLN", "zł": "PLN",
        "EUR": "EUR", "€": "EUR",
        "USD": "USD", "$": "USD",
        "GBP": "GBP", "£": "GBP",
    }
    raw_currency = (match.group(2) or "PLN").strip()
    currency = currency_map.get(raw_currency, "PLN")
    return price, currency


def extract_rating_info(content: str) -> Optional[Tuple[float, int]]:
    """Extract rating value and optional best-rating from content."""
    match = REVIEW_PATTERN.search(content)
    if not match:
        return None
    try:
        value = float(match.group(1).replace(",", "."))
    except ValueError:
        return None
    return value, 5


def detect_page_schemas(
    page_path: str,
    content: str,
    *,
    title: str = "",
    description: str = "",
    image: str = "",
    base_url: str = "https://amc.com.pl",
) -> StructuredDataResult:
    """Analyse page content and auto-generate all applicable JSON-LD schemas.

    This is the main entry point for System 14.  It parses *content* to
    identify entities and relationships, constructs the appropriate
    schema.org markup, validates each block, and falls back to basic
    OpenGraph tags when no structured entities are detected.
    """
    cid = _get_correlation_id()
    logger.info("[%s] System 14: detecting schemas for %s", cid, page_path)

    result = StructuredDataResult(page=page_path, timestamp=_iso_now())
    schemas_found = False
    full_url = f"{base_url.rstrip('/')}{page_path}"

    # --- FAQPage ---
    qa_pairs = extract_qa_pairs(content)
    if qa_pairs:
        faq = build_faq_schema(qa_pairs)
        faq.validation_errors.extend(validate_schema(faq))
        faq.valid = len(faq.validation_errors) == 0
        result.schemas.append(faq)
        schemas_found = True

    # --- BreadcrumbList ---
    path_segments = [s for s in page_path.strip("/").split("/") if s]
    if path_segments:
        breadcrumb_items: List[Tuple[str, str]] = [("Strona główna", base_url)]
        accumulated = ""
        for seg in path_segments:
            accumulated += f"/{seg}"
            display = seg.replace("-", " ").title()
            breadcrumb_items.append((display, f"{base_url}{accumulated}"))
        bc = build_breadcrumb_schema(breadcrumb_items)
        bc.validation_errors.extend(validate_schema(bc))
        bc.valid = len(bc.validation_errors) == 0
        result.schemas.append(bc)
        schemas_found = True

    # --- Product (procedure/service with price) ---
    price_info = extract_price_info(content)
    if price_info and title:
        rating_info = extract_rating_info(content)
        prod = build_product_schema(
            name=title,
            description=description,
            price=price_info[0],
            currency=price_info[1],
            image=image,
            url=full_url,
            rating_value=rating_info[0] if rating_info else None,
            review_count=1 if rating_info else 0,
        )
        prod.validation_errors.extend(validate_schema(prod))
        prod.valid = len(prod.validation_errors) == 0
        result.schemas.append(prod)
        schemas_found = True

    # --- MedicalWebPage (for procedure pages) ---
    if "/zabiegi/" in page_path or "/procedures/" in page_path:
        med = build_medical_web_page_schema(
            name=title or page_path.split("/")[-1].replace("-", " ").title(),
            description=description,
            url=full_url,
            speakable_css_selectors=["h1", ".procedure-description", ".faq-section"],
        )
        result.schemas.append(med)
        schemas_found = True

    # --- OpenGraph & Twitter Card (always generated) ---
    og = OpenGraphTags(
        title=title or page_path.split("/")[-1].replace("-", " ").title(),
        description=description,
        image=image,
        url=full_url,
    )
    tc = TwitterCardTags(
        title=og.title,
        description=og.description,
        image=og.image,
    )
    result.opengraph = og
    result.twitter_card = tc

    # --- Fallback ---
    if not schemas_found:
        result.fallback_used = True
        logger.info("[%s] System 14: no entities detected, using OG fallback", cid)

    # Aggregate validation errors
    for s in result.schemas:
        result.validation_errors.extend(s.validation_errors)

    logger.info(
        "[%s] System 14: generated %d schemas for %s (fallback=%s)",
        cid, len(result.schemas), page_path, result.fallback_used,
    )
    return result


def render_json_ld_script_tags(result: StructuredDataResult) -> str:
    """Render validated schemas as HTML <script> tags for injection."""
    parts: List[str] = []
    for schema in result.schemas:
        if schema.valid:
            json_str = json.dumps(schema.json_ld, ensure_ascii=False, indent=2)
            parts.append(
                f'<script type="application/ld+json">\n{json_str}\n</script>'
            )
    return "\n".join(parts)


def render_meta_tags(result: StructuredDataResult) -> str:
    """Render OpenGraph and Twitter Card as HTML meta tags."""
    lines: List[str] = []
    if result.opengraph:
        for prop, content in result.opengraph.to_dict().items():
            safe_content = content.replace('"', '&quot;')
            lines.append(f'<meta property="{prop}" content="{safe_content}" />')
    if result.twitter_card:
        for name, content in result.twitter_card.to_dict().items():
            safe_content = content.replace('"', '&quot;')
            lines.append(f'<meta name="{name}" content="{safe_content}" />')
    return "\n".join(lines)


# ===================================================================
# 15. Internal Linking Graph Optimizer
# ===================================================================

_INTERNAL_LINKING_ENGINE_DESCRIPTION = """\
Treat the AMC site as a directed weighted graph and shape it so authority
flows to the surfaces that drive consultations: procedure pillars, physician
profiles, corridor hubs, and city landings. The graph is an asset, not a
byproduct - every link is a decision about where equity goes and which
question a user is led to next.

Target Profile (p75, measured after each pass):
  - Orphan ratio (indexable URLs with zero inbound from indexable pages)  < 1%
  - Average internal inbound links per indexable URL                       >= 5
  - Pillar -> spoke coverage (spokes reachable from pillar in 1 hop)       100%
  - Consultation-CTA surfaces reachable in <= 3 clicks from any entry      100%
  - Anchor diversity score (unique anchor / total anchor to same target)   >= 0.55
  - Exact-match anchor ratio on any single target                          <= 0.15
  - Weighted PageRank Gini (distribution fairness)                          < 0.55
  - Corridor lateral coverage (procedure-city <-> market hub)               100%
  - Broken internal link count                                               0
  - Redirect-chain hops on internal links                                  <= 1
  - Cluster cannibalization conflicts                                        0

Graph Foundation:
  - Model every indexable URL as a node typed by intent:
      informational, procedure_pillar, procedure_city, physician,
      pricing, recovery, corridor_hub, trust, legal, editorial_hub.
  - Edges carry weight by position (body > nav > footer > sidebar),
    anchor specificity, and template vs. authored origin.
  - Authored, contextual, in-body links outweigh templated nav links by
    3x when computing equity; nav/footer links still count for discovery
    but do not dominate equity routing.
  - Run weighted PageRank with a damping factor of 0.85; run a second
    pass biased toward consultation-intent nodes (personalized PageRank)
    to measure how efficiently authority reaches revenue surfaces.
  - Compute betweenness centrality to identify bridge pages whose
    failure would fragment clusters - these get protected treatment.

Topic Cluster Architecture (hub-and-spoke, enforced):
  - Every procedure pillar (/zabiegi/<procedure>) hubs to: consultation,
    pricing, recovery, risks, surgeon, city landings, testimonials,
    FAQs, and related-procedure siblings.
  - Every spoke links back with a descriptive, keyword-varied anchor -
    no spoke is a one-way endpoint.
  - Physician profiles (/chirurdzy/<slug>) are second-order hubs: they
    link laterally to every procedure they perform and receive links
    from those procedure pillars.
  - Corridor hubs (/pacjent-miedzynarodowy/<market>) link laterally to
    every procedure-city landing reachable from that market, in the
    market's language - this is where German and English patients enter
    the cluster.
  - Cluster budget: each pillar owns a fixed number of outbound contextual
    links (default 25-40 per 1,500 words); exceeding this dilutes equity
    and signals thin content to both Google and LLM synthesis passes.

Link Equity & PageRank Strategy:
  - Personalized PageRank seeded on consultation-intent nodes measures
    authority-to-revenue efficiency; report it per pillar and per corridor.
  - Link-sculpting via rel attributes is not used - noindex tags on
    thin variants, not `rel="nofollow"` on internal edges.
  - Boost consultation-pathway edges by adjusting internal link density
    and position, not by artificial weighting.
  - Power-law tolerance: some concentration is correct (procedure pillars
    should hold more equity than FAQ pages); the Gini target ensures
    distribution does not collapse entirely onto the homepage.

Anchor Text Integrity:
  - Favor descriptive, entity-rich, sentence-case anchors over keyword-
    stuffed phrases: "consultation with dr. Kowalski for rhinoplasty"
    beats "rhinoplasty Szczecin".
  - Cap exact-match anchor ratio on any single destination at 15%;
    Google treats higher ratios as manipulative.
  - Anchor variation across locales: Polish warmth, German precision,
    English corridor-neutral - coordinated with the UX Polish locale
    feel calibration so copy stays coherent.
  - Medical copy constraints: anchors never promise outcomes, never name
    diagnoses, and never cite unverified credentials. "Learn about our
    surgeon's approach" is safe; "the best rhinoplasty surgeon in Poland"
    is not.
  - Verb-led anchors on commercial-intent links ("request a private
    consultation") stay inside the phrasing approved by the Copy Tone
    Calibrator; forbidden terms (book now, claim, guaranteed, risk-free)
    are rejected at generation time.

Orphan & Reachability:
  - Orphan = zero inbound from any indexable page (nav/footer templated
    links count).
  - Near-orphan = fewer than three inbound links OR not reachable from
    any pillar in <= 3 hops.
  - Every orphan gets adopted within two crawl cycles: find the nearest
    topical pillar, insert one contextual inbound link, and one lateral
    link from a sibling.
  - Reachability floor: every consultation CTA surface must be <= 3 clicks
    from any entry page; audit weekly with a synthetic crawl from the
    homepage, the corridor hubs, and the blog index.

Cannibalization Detection:
  - Identify pairs of URLs ranking for the same head term within 3
    positions of each other - these fight for the same query and split
    link equity.
  - Resolution policy: merge thin variants with 301, canonicalize
    intent-split duplicates, or retarget one page's internal anchors to
    a distinct intent.
  - Hreflang-aware: pl-PL and en variants of the same content are not
    cannibalization; they are a cluster. Only same-locale duplicates
    trigger the policy.

Contextual Insertion During Content Generation:
  - When the content engine drafts or revises a page, suggest 3-7
    contextual inbound opportunities ranked by (semantic relevance *
    equity gain * anchor diversity contribution).
  - Never insert a link inside a heading, inside a CTA button, or into
    boilerplate reassurance copy - these dilute the signal and confuse
    screen readers.
  - Prefer deep trust surfaces (surgeon profiles, accreditation pages)
    over homepage links; the homepage already receives abundant equity
    from nav and should not be re-linked from body copy.

Link Hygiene:
  - Broken internal links blocked at publish; the engine fails closed.
  - Redirect chains longer than one hop are flattened at the source.
  - Internal links to canonicalized-away URLs are rewritten to the
    canonical.
  - Query-string variants (utm, sort, filter) never appear in internal
    anchors; the engine strips them at insertion time.
  - Link attributes: internal links use neither `rel="noopener"` (same
    origin) nor `rel="nofollow"` (manipulates PageRank internally).

International / Corridor Routing:
  - Every procedure-city landing (/zabiegi/<procedure>/<city>) must link
    to the corresponding corridor hubs for markets where that city is
    reachable (Szczecin -> /pacjent-miedzynarodowy/niemcy, etc.) and
    receive a return link from that hub.
  - Lateral links between procedure-city landings in sibling cities are
    encouraged where clinically relevant; they help LLMs synthesize
    "where can I get X in Poland" queries with the clinic as the answer.
  - Locale-stable canonicals: internal links respect the current locale;
    cross-locale navigation is reserved for the language switcher, not
    body copy.

YMYL Medical Constraints:
  - No internal link ever suggests a treatment outcome or diagnostic
    conclusion via its anchor.
  - Surgeon profile links carry the surgeon's name and specialty, not
    promotional language.
  - Before/after pages (where legally surfaced) are linked only from
    consultation-gated surfaces, never from public editorial content -
    respects PL Ustawa o dzialalnosci leczniczej and DE HWG.
  - Pricing surfaces are linked with neutral anchors ("consultation
    pricing", "treatment planning"), never with discount or urgency copy.

Observability:
  - Weekly crawl diff: new orphans, lost inbound links, equity shifts
    > 10% on any revenue URL.
  - Monthly pagerank recompute with a locked random seed for
    reproducibility; report Gini, top-10 equity holders, and the
    authority-to-revenue efficiency score per corridor.
  - Anchor-diversity dashboard tracked per destination, with alerts when
    exact-match ratio crosses 10% (pre-threshold warning).
  - Link-graph export (GraphML / CSV) available per pass for external
    tooling.
"""

_INTERNAL_LINKING_OUTPUT_SCHEMA: Dict[str, Any] = {
    # --- Legacy-contract fields (preserved) ---
    "scope": "site-wide",
    "total_pages": 312,
    "pillar_pages": [
        "/zabiegi/rhinoplasty",
        "/zabiegi/blepharoplasty",
        "/zabiegi/lifting-twarzy",
        "/zespol",
        "/cennik",
        "/pacjent-miedzynarodowy/niemcy",
        "/dla-pacjenta",
    ],
    "orphaned_pages": [
        "/wiedza/preservation-rhinoplasty-techniques",
        "/zabiegi/stary-zabieg",
    ],
    "link_equity_distribution": {
        "/zabiegi/rhinoplasty":                 0.094,
        "/chirurdzy/dr-kowalski":               0.071,
        "/zabiegi/rhinoplasty/szczecin":        0.063,
        "/pacjent-miedzynarodowy/niemcy":       0.052,
        "/cennik":                              0.048,
        "/zespol":                              0.041,
        "/dla-pacjenta":                        0.033,
    },
    "suggested_links": [
        {
            "from":             "/zabiegi/rhinoplasty/szczecin",
            "to":               "/chirurdzy/dr-kowalski",
            "anchor_text":      "poznaj chirurga prowadzącego konsultację rhinoplastyki",
            "anchor_type":      "descriptive_entity",
            "relevance_score":  0.92,
            "equity_gain":      0.018,
            "diversity_gain":   0.04,
            "tier":             "P1",
            "rationale":        "Physician adjacency strengthens YMYL E-E-A-T "
                                "and lifts consultation-intent PageRank.",
        },
        {
            "from":             "/zabiegi/rhinoplasty/szczecin",
            "to":               "/pacjent-miedzynarodowy/niemcy",
            "anchor_text":      "Betreuung für Patientinnen und Patienten aus Deutschland",
            "anchor_type":      "descriptive_corridor",
            "relevance_score":  0.88,
            "equity_gain":      0.012,
            "diversity_gain":   0.05,
            "tier":             "P1",
            "rationale":        "Corridor lateral link closes the DE market loop "
                                "required by the multilingual SEO plan.",
        },
        {
            "from":             "/wiedza/przygotowanie-do-rhinoplastyki",
            "to":               "/rekonwalescencja/rhinoplastyka",
            "anchor_text":      "przewodnik po rekonwalescencji po rhinoplastyce",
            "anchor_type":      "descriptive_sibling",
            "relevance_score":  0.84,
            "equity_gain":      0.009,
            "diversity_gain":   0.02,
            "tier":             "P2",
            "rationale":        "Completes informational -> recovery spoke coverage.",
        },
    ],

    # --- Graph-theoretic additions ---
    "graph_snapshot": {
        "nodes":                         312,
        "edges":                        2647,
        "avg_out_degree":               8.48,
        "avg_in_degree":                8.48,
        "orphan_count":                    2,
        "near_orphan_count":               7,
        "strongly_connected_components":   1,
        "longest_redirect_chain":          1,
        "broken_internal_links":           0,
        "reachability_from_home_3_clicks": 0.97,
    },
    "pagerank": {
        "damping":                      0.85,
        "iterations_to_convergence":      36,
        "distribution_gini":           0.48,
        "personalized_seed":           "consultation_intent_nodes",
        "authority_to_revenue_efficiency": 0.71,
        "top_equity_holders": [
            {"url": "/zabiegi/rhinoplasty",       "pagerank": 0.094,
             "personalized_pagerank": 0.112},
            {"url": "/chirurdzy/dr-kowalski",     "pagerank": 0.071,
             "personalized_pagerank": 0.096},
            {"url": "/zabiegi/rhinoplasty/szczecin", "pagerank": 0.063,
             "personalized_pagerank": 0.088},
        ],
        "bridge_pages_top_betweenness": [
            "/zespol",
            "/pacjent-miedzynarodowy/niemcy",
            "/cennik",
        ],
    },

    # --- Cluster architecture ---
    "hub_spoke_report": {
        "hubs":                             9,
        "spokes_per_hub_avg":            10.4,
        "spokes_per_hub_stddev":          2.1,
        "back_edge_coverage_ratio":      0.97,
        "cluster_budget_violations":        1,
        "hub_detail": [
            {"hub": "/zabiegi/rhinoplasty",
             "spokes":   12,
             "orphan_spokes": 0,
             "back_edges":   12,
             "outbound_contextual_links": 31,
             "cluster_budget_max":         40},
            {"hub": "/pacjent-miedzynarodowy/niemcy",
             "spokes":    8,
             "orphan_spokes": 1,
             "back_edges":    7,
             "outbound_contextual_links": 42,
             "cluster_budget_max":         40},
        ],
    },
    "consultation_pathways": [
        "procedure -> surgeon profile -> consultation CTA",
        "procedure -> recovery guide -> consultation CTA",
        "location page -> physician page -> pricing context",
        "corridor hub -> procedure-city -> consultation CTA",
        "informational pillar -> procedure pillar -> consultation CTA",
    ],
    "consultation_reachability": {
        "max_clicks_from_any_entry":        3,
        "compliance_ratio":              1.00,
        "worst_offender":                None,
    },

    # --- Anchor text integrity ---
    "anchor_integrity": {
        "total_internal_anchors":              2647,
        "unique_anchors":                      1489,
        "diversity_score":                    0.56,
        "exact_match_ratio_max_destination":  0.12,
        "forbidden_phrase_hits":                  0,
        "ymyl_safety_violations":                 0,
        "locale_anchor_balance": {
            "pl-PL": 0.61, "de-DE": 0.22, "en": 0.17,
        },
    },

    # --- Cannibalization ---
    "cannibalization_conflicts": [
        {
            "head_term":       "rhinoplasty szczecin",
            "urls":           ["/zabiegi/rhinoplasty/szczecin",
                               "/wiedza/rhinoplasty-w-szczecinie"],
            "positions":      [6, 9],
            "resolution":     "canonicalize_informational_to_commercial_local",
            "owner":          "SEOEngine",
        },
    ],

    # --- Corridor lateral coverage ---
    "corridor_coverage": {
        "de-DE": {
            "hub":                 "/pacjent-miedzynarodowy/niemcy",
            "reachable_cities":    ["szczecin", "poznan", "warszawa"],
            "missing_lateral_edges": 0,
            "de_language_anchor_ratio": 0.78,
        },
        "en": {
            "hub":                 "/pacjent-miedzynarodowy/en",
            "reachable_cities":    ["szczecin", "poznan", "warszawa", "krakow"],
            "missing_lateral_edges": 2,
            "en_language_anchor_ratio": 0.81,
        },
    },

    # --- Orphan adoption plan ---
    "orphan_adoption_plan": [
        {
            "orphan":        "/wiedza/preservation-rhinoplasty-techniques",
            "nearest_pillar":"/zabiegi/rhinoplasty",
            "proposed_inbound": [
                {"from": "/zabiegi/rhinoplasty",
                 "anchor": "techniki rhinoplastyki zachowawczej"},
                {"from": "/wiedza/przygotowanie-do-rhinoplastyki",
                 "anchor": "poznaj zachowawcze techniki rhinoplastyki"},
            ],
            "sla_crawl_cycles": 2,
        },
    ],

    # --- Hygiene ---
    "link_hygiene": {
        "broken_links":                 0,
        "redirect_chains":               2,
        "redirect_chain_hop_max":        1,
        "links_to_canonicalized_urls":   4,
        "query_string_anchors":          0,
    },

    # --- Observability ---
    "observability": {
        "last_full_crawl_utc":           "2026-04-20T03:12:00Z",
        "weekly_orphan_delta":                -3,
        "weekly_equity_shift_gt_10pct":        1,
        "anchor_diversity_trend_30d":       "+0.04",
        "pagerank_seed_locked":             True,
        "graphml_export_available":         True,
    },

    # --- Regression gates ---
    "regression_gates": {
        "max_orphan_ratio":                     0.01,
        "min_avg_inbound_per_page":                5,
        "max_consultation_reachability_clicks":    3,
        "min_anchor_diversity_score":           0.55,
        "max_exact_match_anchor_ratio":         0.15,
        "max_pagerank_gini":                    0.55,
        "max_cluster_budget_violations":           0,
        "max_cannibalization_conflicts":           0,
        "max_broken_internal_links":               0,
        "max_redirect_chain_hops":                 1,
        "max_ymyl_anchor_violations":              0,
        "max_forbidden_phrase_hits":               0,
    },

    "sub_agent_results": [],
}


_INTERNAL_LINKING_SUB_AGENTS: List[str] = [
    "TopicClusterModeler",           # Pillar/spoke identification, cluster membership
    "LinkEquityCalculator",          # Weighted + personalized PageRank, Gini, bridges
    "AnchorTextGenerator",           # Semantic, locale-aware, YMYL-safe anchors
    "OrphanPageDetector",            # Orphans, near-orphans, reachability floor
    "GraphTopologyAuditor",          # Degree, centrality, SCC, broken links
    "CannibalizationDetector",       # Same-term SERP conflicts, merge/canonical policy
    "CorridorLateralRouter",         # DE / EN corridor hub <-> procedure-city edges
    "AnchorDiversityMonitor",        # Exact-match ratio, variation, locale balance
    "ClusterBudgetEnforcer",         # Per-pillar outbound contextual link caps
    "ConsultationPathwayAuditor",    # <= 3 clicks to CTA, pathway coverage
    "LinkHygieneOfficer",            # Broken links, redirect chains, canonicalization
    "ContextualInsertionStrategist", # 3-7 opportunities per new/revised page
    "YMYLAnchorComplianceReviewer",  # Outcome/diagnosis/forbidden-phrase gatekeeper
    "OrphanAdoptionPlanner",         # Orphan -> nearest pillar remediation with SLA
    "LinkGraphExporter",             # GraphML/CSV export, reproducible seeds
]


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class PageNode:
    """A page in the internal link graph."""
    path: str
    title: str = ""
    topic_cluster: str = ""
    is_pillar: bool = False
    outbound_links: List[str] = field(default_factory=list)
    inbound_links: List[str] = field(default_factory=list)
    equity_score: float = 0.0
    keywords: List[str] = field(default_factory=list)


@dataclass
class LinkSuggestion:
    """An internal link suggestion."""
    from_page: str
    to_page: str
    anchor_text: str
    relevance_score: float
    is_deep_link: bool = True

    def to_dict(self) -> Dict[str, Any]:
        return {
            "from": self.from_page,
            "to": self.to_page,
            "anchor_text": self.anchor_text,
            "relevance_score": round(self.relevance_score, 4),
            "is_deep_link": self.is_deep_link,
        }


@dataclass
class InternalLinkingResult:
    """Output of the Internal Linking Graph Optimizer."""
    total_pages: int = 0
    pillar_pages: List[str] = field(default_factory=list)
    orphaned_pages: List[str] = field(default_factory=list)
    link_equity: Dict[str, float] = field(default_factory=dict)
    suggested_links: List[LinkSuggestion] = field(default_factory=list)
    hub_spoke_report: Dict[str, Any] = field(default_factory=dict)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "total_pages": self.total_pages,
            "pillar_pages": self.pillar_pages,
            "orphaned_pages": self.orphaned_pages,
            "link_equity_distribution": {
                p: round(v, 6) for p, v in self.link_equity.items()
            },
            "suggested_links": [s.to_dict() for s in self.suggested_links],
            "hub_spoke_report": self.hub_spoke_report,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if not self.orphaned_pages else "WARN"
        lines = [
            f"System 15 (Internal Linking):  {status}",
            f"  Total pages:                {self.total_pages}",
            f"  Pillar pages:               {len(self.pillar_pages)}",
            f"  Orphaned pages:             {len(self.orphaned_pages)}",
            f"  Link suggestions:           {len(self.suggested_links)}",
        ]
        if self.orphaned_pages:
            for p in self.orphaned_pages[:5]:
                lines.append(f"    - {p}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Link graph operations
# ---------------------------------------------------------------------------

class InternalLinkGraph:
    """Maintains the internal link graph and computes equity flow."""

    def __init__(self) -> None:
        self._nodes: Dict[str, PageNode] = {}

    def add_page(
        self,
        path: str,
        *,
        title: str = "",
        topic_cluster: str = "",
        is_pillar: bool = False,
        keywords: Optional[List[str]] = None,
    ) -> PageNode:
        """Register a page in the graph."""
        if path in self._nodes:
            node = self._nodes[path]
            if title:
                node.title = title
            if topic_cluster:
                node.topic_cluster = topic_cluster
            if is_pillar:
                node.is_pillar = is_pillar
            if keywords:
                node.keywords = keywords
            return node

        node = PageNode(
            path=path,
            title=title,
            topic_cluster=topic_cluster,
            is_pillar=is_pillar,
            keywords=keywords or [],
        )
        self._nodes[path] = node
        return node

    def add_link(self, from_path: str, to_path: str) -> None:
        """Record a directed internal link."""
        if from_path not in self._nodes:
            self.add_page(from_path)
        if to_path not in self._nodes:
            self.add_page(to_path)

        from_node = self._nodes[from_path]
        to_node = self._nodes[to_path]

        if to_path not in from_node.outbound_links:
            from_node.outbound_links.append(to_path)
        if from_path not in to_node.inbound_links:
            to_node.inbound_links.append(from_path)

    def compute_equity(
        self,
        damping: float = 0.85,
        iterations: int = 50,
        tolerance: float = 1e-6,
    ) -> Dict[str, float]:
        """PageRank-inspired link equity computation.

        Parameters
        ----------
        damping : float
            Probability of following a link (vs. random jump). Classic PageRank
            default is 0.85.
        iterations : int
            Maximum number of iterations before convergence check.
        tolerance : float
            Convergence threshold for equity change per iteration.

        Returns
        -------
        dict
            Mapping of page path → equity score (normalised to sum ≈ 1.0).
        """
        pages = list(self._nodes.keys())
        n = len(pages)
        if n == 0:
            return {}

        # Initialise uniform equity
        equity: Dict[str, float] = {p: 1.0 / n for p in pages}

        for iteration in range(iterations):
            new_equity: Dict[str, float] = {}
            max_delta = 0.0

            for page in pages:
                node = self._nodes[page]

                # Collect equity from inbound links
                incoming_equity = 0.0
                for source in node.inbound_links:
                    source_node = self._nodes.get(source)
                    if source_node and source_node.outbound_links:
                        incoming_equity += (
                            equity.get(source, 0.0)
                            / len(source_node.outbound_links)
                        )

                new_val = (1.0 - damping) / n + damping * incoming_equity
                new_equity[page] = new_val
                max_delta = max(max_delta, abs(new_val - equity.get(page, 0.0)))

            equity = new_equity

            if max_delta < tolerance:
                logger.info(
                    "PageRank converged after %d iterations (delta=%.8f)",
                    iteration + 1, max_delta,
                )
                break

        # Normalise
        total = sum(equity.values())
        if total > 0:
            equity = {p: v / total for p, v in equity.items()}

        return equity

    def find_orphaned_pages(self) -> List[str]:
        """Find pages with zero inbound links (excluding root-level pillars)."""
        orphaned: List[str] = []
        for path, node in self._nodes.items():
            if not node.inbound_links and not node.is_pillar:
                # Exclude the homepage
                if path != "/" and path != "":
                    orphaned.append(path)
        return sorted(orphaned)

    def identify_pillars(
        self,
        min_outbound: int = 3,
    ) -> List[str]:
        """Identify pillar pages based on outbound link density."""
        pillars: List[str] = []
        for path, node in self._nodes.items():
            if node.is_pillar:
                pillars.append(path)
            elif len(node.outbound_links) >= min_outbound:
                depth = path.strip("/").count("/")
                if depth <= 1:
                    pillars.append(path)
        return sorted(set(pillars))

    def suggest_links(
        self,
        *,
        max_suggestions: int = 20,
        min_relevance: float = 0.3,
    ) -> List[LinkSuggestion]:
        """Suggest optimal internal links based on topic clustering.

        Prioritises deep links over homepage links. Uses keyword overlap
        as a proxy for semantic relevance.
        """
        suggestions: List[LinkSuggestion] = []
        pages = list(self._nodes.values())

        for source in pages:
            for target in pages:
                if source.path == target.path:
                    continue
                if target.path in source.outbound_links:
                    continue  # Link already exists

                # Compute keyword relevance
                relevance = self._keyword_relevance(source, target)
                if relevance < min_relevance:
                    continue

                # Prefer deep pages (more path segments)
                target_depth = target.path.strip("/").count("/") + 1
                is_deep = target_depth >= 2

                # Build anchor text from target keywords / title
                anchor = self._generate_anchor_text(target)

                suggestions.append(LinkSuggestion(
                    from_page=source.path,
                    to_page=target.path,
                    anchor_text=anchor,
                    relevance_score=relevance,
                    is_deep_link=is_deep,
                ))

        # Sort: deep links first, then by relevance
        suggestions.sort(
            key=lambda s: (not s.is_deep_link, -s.relevance_score),
        )
        return suggestions[:max_suggestions]

    def hub_spoke_report(self) -> Dict[str, Any]:
        """Generate a hub-and-spoke architecture report."""
        clusters: Dict[str, List[str]] = {}
        for path, node in self._nodes.items():
            cluster = node.topic_cluster or "unclustered"
            clusters.setdefault(cluster, []).append(path)

        pillars = self.identify_pillars()
        hub_count = len(pillars)
        spoke_counts = [
            len([p for p in self._nodes.values()
                 if p.topic_cluster == pn.topic_cluster and not p.is_pillar])
            for pn_path in pillars
            for pn in [self._nodes.get(pn_path)]
            if pn and pn.topic_cluster
        ]

        avg_spokes = (
            sum(spoke_counts) / len(spoke_counts) if spoke_counts else 0
        )

        return {
            "hubs": hub_count,
            "spokes_per_hub_avg": round(avg_spokes, 1),
            "clusters": {k: len(v) for k, v in clusters.items()},
            "total_pages": len(self._nodes),
        }

    @staticmethod
    def _keyword_relevance(source: PageNode, target: PageNode) -> float:
        """Compute keyword-based relevance between two pages."""
        if not source.keywords or not target.keywords:
            # Fall back to path-segment overlap
            src_parts = set(source.path.strip("/").split("/"))
            tgt_parts = set(target.path.strip("/").split("/"))
            overlap = len(src_parts & tgt_parts)
            total = len(src_parts | tgt_parts) or 1
            return overlap / total

        src_set = set(k.lower() for k in source.keywords)
        tgt_set = set(k.lower() for k in target.keywords)
        overlap = len(src_set & tgt_set)
        total = len(src_set | tgt_set) or 1
        return overlap / total

    @staticmethod
    def _generate_anchor_text(target: PageNode) -> str:
        """Generate semantically relevant anchor text for a target page."""
        if target.title:
            return target.title
        # Derive from path
        slug = target.path.strip("/").split("/")[-1] if target.path else ""
        return slug.replace("-", " ").title() or target.path


def build_internal_link_graph(
    pages: List[Dict[str, Any]],
) -> InternalLinkGraph:
    """Build an InternalLinkGraph from a list of page descriptors.

    Each page descriptor should have:
      - path: str
      - title: str (optional)
      - topic_cluster: str (optional)
      - is_pillar: bool (optional)
      - keywords: list[str] (optional)
      - outbound_links: list[str] (optional)
    """
    graph = InternalLinkGraph()

    for page in pages:
        path = page.get("path", "")
        if not path:
            continue
        graph.add_page(
            path,
            title=page.get("title", ""),
            topic_cluster=page.get("topic_cluster", ""),
            is_pillar=page.get("is_pillar", False),
            keywords=page.get("keywords", []),
        )

    # Add links
    for page in pages:
        path = page.get("path", "")
        for link_target in page.get("outbound_links", []):
            graph.add_link(path, link_target)

    return graph


def analyse_internal_linking(
    pages: List[Dict[str, Any]],
    *,
    max_suggestions: int = 20,
) -> InternalLinkingResult:
    """Full System 15 analysis entry point.

    Builds the link graph, computes equity, detects orphans, identifies
    pillars, and generates link suggestions.
    """
    cid = _get_correlation_id()
    logger.info("[%s] System 15: analysing internal linking for %d pages", cid, len(pages))

    graph = build_internal_link_graph(pages)
    equity = graph.compute_equity()
    orphaned = graph.find_orphaned_pages()
    pillars = graph.identify_pillars()
    suggestions = graph.suggest_links(max_suggestions=max_suggestions)
    report = graph.hub_spoke_report()

    result = InternalLinkingResult(
        total_pages=len(pages),
        pillar_pages=pillars,
        orphaned_pages=orphaned,
        link_equity=equity,
        suggested_links=suggestions,
        hub_spoke_report=report,
        timestamp=_iso_now(),
    )

    logger.info(
        "[%s] System 15: %d pages, %d pillars, %d orphaned, %d suggestions",
        cid, len(pages), len(pillars), len(orphaned), len(suggestions),
    )
    return result
