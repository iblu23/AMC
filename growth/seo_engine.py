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
Transform the site into a search-dominating authority through comprehensive,
intent-driven optimization.

Capabilities:
  - Advanced keyword clustering by search intent (informational, commercial,
    transactional, navigational) and semantic relevance.
  - Automated, scalable programmatic SEO page generation with dynamic content
    templates.
  - Intelligent internal linking optimizer that maps link equity flow and
    identifies orphaned pages.
  - Strict semantic HTML enforcement for improved accessibility and crawler
    comprehension.
  - Dynamic Schema.org auto-injection (FAQ, Article, Product, HowTo,
    VideoObject, etc.) based on page content analysis.
  - SERP feature targeting and optimization (featured snippets, PAA,
    knowledge panels).
  - Competitor content and backlink gap analysis.
"""

_SEO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/feature-x",
    "primary_intent": "commercial",
    "target_keyword_clusters": [
        {
            "head_term": "best project management software",
            "related_terms": [],
            "search_volume": 12000,
        },
        {
            "head_term": "agile tool comparison",
            "related_terms": [],
            "search_volume": 8500,
        },
    ],
    "missing_semantic_entities": [
        "Gantt chart",
        "Kanban board",
        "resource allocation",
    ],
    "content_optimization_score": 88,
    "internal_links_added": 12,
    "internal_links_suggested": 5,
    "schema_applied": ["FAQPage", "SoftwareApplication"],
    "serp_feature_opportunities": [
        "Featured Snippet for 'how to choose project management tool'",
    ],
    "competitor_gap_topics": [
        "ROI calculation templates",
        "client onboarding workflows",
    ],
}

_SEO_SUB_AGENTS = [
    "KeywordStrategist",       # Keyword Strategist & Intent Mapper
    "ContentOptimizer",        # Content Optimizer & Entity Enricher
    "TechnicalSEOAuditor",     # Technical SEO Auditor & Crawl Budget Manager
    "BacklinkAnalyst",         # Backlink Profile Analyst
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
Strategically distribute SEO authority across the site through an
intelligent internal linking graph.

Capabilities:
    - Dynamic topic cluster modeling across procedures, physicians,
        locations, recovery guides, pricing, and consultation pathways.
    - PageRank-inspired link equity flow tuned for local-intent and
        surgeon-authority pages.
    - Optimal internal link suggestions with semantically relevant,
        medically safe, and conversion-supportive anchor text.
    - Hub-and-spoke reporting for procedure clusters, physician hubs,
        and international patient journeys.
    - Orphaned page detection and crawl-path strengthening.
    - Automatic contextual internal link insertion during content
        generation or revision with preference for deep trust surfaces.
    - Prioritisation of deep links over homepage links.
"""

_INTERNAL_LINKING_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "site-wide",
    "total_pages": 45,
    "pillar_pages": ["/zabiegi", "/zespol", "/cennik", "/dla-pacjenta"],
    "orphaned_pages": ["/zabiegi/stary-zabieg"],
    "link_equity_distribution": {
        "/zabiegi": 0.18,
        "/zespol": 0.15,
        "/cennik": 0.14,
        "/dla-pacjenta": 0.11,
    },
    "suggested_links": [
        {
            "from": "/zabiegi/rhinoplasty/szczecin",
            "to": "/zespol/dr-kowalski",
            "anchor_text": "poznaj chirurga prowadzącego konsultację rhinoplastyki",
            "relevance_score": 0.92,
        },
    ],
    "hub_spoke_report": {
        "hubs": 4,
        "spokes_per_hub_avg": 8.3,
    },
    "consultation_pathways": [
        "procedure -> surgeon profile -> consultation CTA",
        "procedure -> recovery guide -> consultation CTA",
        "location page -> physician page -> pricing context",
    ],
    "sub_agent_results": [],
}

_INTERNAL_LINKING_SUB_AGENTS = [
    "TopicClusterModeler",     # Identifies pillar/spoke relationships
    "LinkEquityCalculator",    # PageRank-inspired equity flow
    "AnchorTextGenerator",     # Semantic anchor text generation
    "OrphanPageDetector",      # Finds pages with no inbound links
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
