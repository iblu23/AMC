"""
test_evolution.py
Unit tests for evolution modules:
- runtime.evolution.analytics
- runtime.evolution.benchmarks
- runtime.evolution.optimization
- runtime.evolution.skills
- growth.cro_system
- growth.seo_engine
- core.design_token_registry
- core.engine_outputs
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from unittest.mock import MagicMock, Mock, patch

import pytest

from core.design_token_registry import (
    DesignToken,
    DesignTokenCategory,
    DesignTokenRegistry,
    DesignTokenValue,
    TokenReference,
)
from core.engine_outputs import (
    EngineOutput,
    OutputFormat,
    OutputMetadata,
    OutputProcessor,
    OutputValidation,
)
from growth.cro_system import (
    ConversionFunnel,
    ConversionOptimizer,
    CROExperiment,
    CROVariant,
    ExperimentResult,
    FunnelStage,
)
from growth.seo_engine import (
    ContentOptimizer,
    KeywordAnalysis,
    KeywordResearch,
    LinkGraph,
    MetadataOptimizer,
    PageAnalysis,
    SEOAudit,
    SEOEngine,
    SearchVisibility,
    StructuredDataGenerator,
    TechnicalSEO,
)
from runtime.evolution import (
    BenchmarkResult,
    BenchmarkRunner,
    BenchmarkSuite,
    EvolutionMetrics,
    EvolutionTracker,
    OptimizationEngine,
    OptimizationResult,
    PerformanceAnalytics,
    SkillEvolution,
    SkillRegistry,
    SkillVersion,
)


@pytest.mark.unit
class TestEvolutionAnalytics:
    """Tests for runtime.evolution.analytics module."""

    def test_evolution_metrics_creation(self):
        """Test creating evolution metrics."""
        metrics = EvolutionMetrics(
            metric_id="met-123",
            name="Response Time",
            value=150.5,
            unit="ms",
            timestamp=datetime.utcnow(),
            context={"endpoint": "/api/v1/test"},
        )
        assert metrics.name == "Response Time"
        assert metrics.value == 150.5

    def test_performance_analytics_creation(self):
        """Test performance analytics creation."""
        analytics = PerformanceAnalytics()
        assert analytics is not None

    def test_performance_analytics_record(self):
        """Test recording metrics."""
        analytics = PerformanceAnalytics()
        metrics = EvolutionMetrics(
            "m1", "Latency", 100, "ms", datetime.utcnow(), {}
        )
        analytics.record(metrics)
        assert len(analytics.get_metrics("Latency")) == 1

    def test_performance_analytics_aggregate(self):
        """Test aggregating metrics."""
        analytics = PerformanceAnalytics()
        for i in range(10):
            analytics.record(
                EvolutionMetrics(f"m{i}", "Latency", 100 + i, "ms", datetime.utcnow(), {})
            )
        agg = analytics.aggregate("Latency")
        assert agg["count"] == 10
        assert agg["avg"] > 100

    def test_evolution_tracker_creation(self):
        """Test evolution tracker creation."""
        tracker = EvolutionTracker()
        assert tracker is not None

    def test_evolution_tracker_track_change(self):
        """Test tracking changes."""
        tracker = EvolutionTracker()
        tracker.track_change(
            change_id="ch-1",
            description="Added caching layer",
            category="performance",
            impact="positive",
            metrics={"latency_reduction": 50},
        )
        assert len(tracker.changes) == 1

    def test_evolution_tracker_get_trends(self):
        """Test getting evolution trends."""
        tracker = EvolutionTracker()
        for i in range(5):
            tracker.track_change(f"ch-{i}", f"Change {i}", "feature", "positive", {})
        trends = tracker.get_trends()
        assert "positive" in trends


@pytest.mark.unit
class TestEvolutionBenchmarks:
    """Tests for runtime.evolution.benchmarks module."""

    def test_benchmark_result_creation(self):
        """Test creating benchmark results."""
        result = BenchmarkResult(
            benchmark_id="bench-123",
            name="API Latency",
            value=45.2,
            unit="ms",
            iterations=1000,
            std_dev=5.3,
            min_value=30.0,
            max_value=60.0,
            timestamp=datetime.utcnow(),
        )
        assert result.name == "API Latency"
        assert result.iterations == 1000

    def test_benchmark_suite_creation(self):
        """Test creating benchmark suites."""
        suite = BenchmarkSuite(
            suite_id="suite-123",
            name="Core Performance",
            benchmarks=[],
        )
        assert suite.name == "Core Performance"

    def test_benchmark_suite_add_benchmark(self):
        """Test adding benchmarks to suite."""
        suite = BenchmarkSuite("suite-1", "Test Suite", [])
        suite.add_benchmark(lambda: 42, "test_fn", iterations=100)
        assert len(suite.benchmarks) == 1

    def test_benchmark_runner_creation(self):
        """Test benchmark runner creation."""
        runner = BenchmarkRunner()
        assert runner is not None

    def test_benchmark_runner_run(self):
        """Test running benchmarks."""
        runner = BenchmarkRunner()
        suite = BenchmarkSuite("suite-1", "Test", [])
        suite.add_benchmark(lambda: sum(range(100)), "sum_test", iterations=10)

        results = runner.run(suite)
        assert len(results) == 1
        assert results[0].name == "sum_test"

    def test_benchmark_result_comparison(self):
        """Test comparing benchmark results."""
        baseline = BenchmarkResult("b1", "Test", 100, "ms", 100, 5, 90, 110, datetime.utcnow())
        current = BenchmarkResult("b2", "Test", 85, "ms", 100, 4, 75, 95, datetime.utcnow())

        improvement = (baseline.value - current.value) / baseline.value
        assert improvement > 0  # Current is faster


@pytest.mark.unit
class TestEvolutionOptimization:
    """Tests for runtime.evolution.optimization module."""

    def test_optimization_result_creation(self):
        """Test creating optimization results."""
        result = OptimizationResult(
            optimization_id="opt-123",
            strategy="caching",
            target_metric="latency",
            before_value=200.0,
            after_value=120.0,
            improvement_percent=40.0,
            applied_at=datetime.utcnow(),
        )
        assert result.strategy == "caching"
        assert result.improvement_percent == 40.0

    def test_optimization_engine_creation(self):
        """Test optimization engine creation."""
        engine = OptimizationEngine()
        assert engine is not None

    def test_optimization_engine_register_strategy(self):
        """Test registering optimization strategies."""
        engine = OptimizationEngine()
        engine.register_strategy(
            "memoization",
            lambda ctx: {"optimized": True, "value": ctx.get("value", 0) * 0.8},
        )
        assert "memoization" in engine.strategies

    def test_optimization_engine_optimize(self):
        """Test running optimization."""
        engine = OptimizationEngine()
        engine.register_strategy(
            "cache",
            lambda ctx: {"cached": True, "latency": ctx.get("latency", 100) * 0.5},
        )

        result = engine.optimize({"latency": 200}, target_metric="latency", strategy="cache")
        assert result is not None

    def test_optimization_result_improvement_calculation(self):
        """Test improvement calculation."""
        result = OptimizationResult(
            "opt-1",
            "test",
            "metric",
            before_value=100,
            after_value=75,
            improvement_percent=25.0,
            applied_at=datetime.utcnow(),
        )
        calculated = ((result.before_value - result.after_value) / result.before_value) * 100
        assert abs(calculated - result.improvement_percent) < 0.01


@pytest.mark.unit
class TestEvolutionSkills:
    """Tests for runtime.evolution.skills module."""

    def test_skill_version_creation(self):
        """Test creating skill versions."""
        version = SkillVersion(
            version_id="v1.2.3",
            major=1,
            minor=2,
            patch=3,
            created_at=datetime.utcnow(),
            changes=["Fixed bug", "Improved performance"],
            breaking=False,
        )
        assert str(version) == "v1.2.3"
        assert not version.breaking

    def test_skill_evolution_creation(self):
        """Test creating skill evolution records."""
        evolution = SkillEvolution(
            skill_id="skill-123",
            name="Code Review",
            current_version=SkillVersion("v1.0.0", 1, 0, 0, datetime.utcnow(), [], False),
            version_history=[],
            performance_history=[],
        )
        assert evolution.skill_id == "skill-123"

    def test_skill_registry_creation(self):
        """Test skill registry creation."""
        registry = SkillRegistry()
        assert len(registry.skills) == 0

    def test_skill_registry_register(self):
        """Test registering skills."""
        registry = SkillRegistry()
        skill = SkillEvolution(
            "skill-1",
            "Test Skill",
            SkillVersion("v1.0.0", 1, 0, 0, datetime.utcnow(), [], False),
            [],
            [],
        )
        registry.register(skill)
        assert len(registry.skills) == 1

    def test_skill_registry_get_version(self):
        """Test getting skill version."""
        registry = SkillRegistry()
        skill = SkillEvolution(
            "skill-1",
            "Test",
            SkillVersion("v2.0.0", 2, 0, 0, datetime.utcnow(), ["Major update"], True),
            [],
            [],
        )
        registry.register(skill)

        version = registry.get_version("skill-1")
        assert version.major == 2
        assert version.breaking

    def test_skill_version_comparison(self):
        """Test version comparison."""
        v1 = SkillVersion("v1.0.0", 1, 0, 0, datetime.utcnow(), [], False)
        v2 = SkillVersion("v1.1.0", 1, 1, 0, datetime.utcnow(), [], False)
        v3 = SkillVersion("v2.0.0", 2, 0, 0, datetime.utcnow(), [], True)

        assert v1 < v2
        assert v2 < v3


@pytest.mark.unit
class TestCROSystem:
    """Tests for growth.cro_system module."""

    def test_cro_variant_creation(self):
        """Test creating CRO variants."""
        variant = CROVariant(
            variant_id="var-123",
            name="Blue Button",
            description="Blue CTA button instead of red",
            changes={"button_color": "blue"},
            traffic_percent=50.0,
        )
        assert variant.name == "Blue Button"
        assert variant.traffic_percent == 50.0

    def test_cro_experiment_creation(self):
        """Test creating CRO experiments."""
        experiment = CROExperiment(
            experiment_id="exp-123",
            name="CTA Color Test",
            hypothesis="Blue button increases conversions",
            variants=[
                CROVariant("control", "Red Button", "Control", {}, 50.0),
                CROVariant("treatment", "Blue Button", "Blue", {"color": "blue"}, 50.0),
            ],
            primary_metric="conversion_rate",
            start_date=datetime.utcnow(),
            end_date=datetime.utcnow() + timedelta(days=14),
        )
        assert len(experiment.variants) == 2
        assert experiment.primary_metric == "conversion_rate"

    def test_funnel_stage_creation(self):
        """Test creating funnel stages."""
        stage = FunnelStage(
            stage_id="stage-123",
            name="Checkout",
            order=3,
            entry_count=1000,
            exit_count=800,
            conversion_rate=0.8,
        )
        assert stage.name == "Checkout"
        assert stage.conversion_rate == 0.8

    def test_conversion_funnel_creation(self):
        """Test creating conversion funnels."""
        funnel = ConversionFunnel(
            funnel_id="funnel-123",
            name="Purchase Funnel",
            stages=[
                FunnelStage("s1", "Landing", 1, 10000, 5000, 0.5),
                FunnelStage("s2", "Product", 2, 5000, 2500, 0.5),
                FunnelStage("s3", "Checkout", 3, 2500, 1000, 0.4),
            ],
        )
        assert len(funnel.stages) == 3
        assert funnel.overall_conversion == 0.1  # 1000 / 10000

    def test_experiment_result_creation(self):
        """Test creating experiment results."""
        result = ExperimentResult(
            experiment_id="exp-123",
            variant_id="var-123",
            sample_size=1000,
            conversions=150,
            conversion_rate=0.15,
            confidence_level=0.95,
            p_value=0.03,
            is_significant=True,
        )
        assert result.is_significant
        assert result.p_value < 0.05

    def test_conversion_optimizer_creation(self):
        """Test conversion optimizer creation."""
        optimizer = ConversionOptimizer()
        assert optimizer is not None

    def test_conversion_optimizer_create_experiment(self):
        """Test creating experiments."""
        optimizer = ConversionOptimizer()
        experiment = optimizer.create_experiment(
            name="Test Experiment",
            hypothesis="X improves Y",
            variants=["control", "treatment"],
            metric="conversion",
        )
        assert experiment.name == "Test Experiment"
        assert len(experiment.variants) == 2

    def test_funnel_stage_drop_off_calculation(self):
        """Test drop-off calculation."""
        stage = FunnelStage("s1", "Test", 1, 1000, 600, 0.6)
        assert stage.drop_off_count == 400
        assert stage.drop_off_rate == 0.4


@pytest.mark.unit
class TestSEOEngine:
    """Tests for growth.seo_engine module."""

    def test_keyword_analysis_creation(self):
        """Test creating keyword analysis."""
        analysis = KeywordAnalysis(
            keyword="python tutorial",
            search_volume=50000,
            difficulty=45,
            cpc=2.5,
            intent="informational",
            related_keywords=["python basics", "learn python"],
        )
        assert analysis.keyword == "python tutorial"
        assert analysis.search_volume == 50000

    def test_page_analysis_creation(self):
        """Test creating page analysis."""
        analysis = PageAnalysis(
            url="https://example.com/page",
            title="Example Page",
            meta_description="Description here",
            word_count=1500,
            readability_score=65,
            keyword_density={"python": 0.02},
            issues=["Title too short"],
        )
        assert analysis.url == "https://example.com/page"
        assert len(analysis.issues) == 1

    def test_seo_audit_creation(self):
        """Test creating SEO audits."""
        audit = SEOAudit(
            audit_id="audit-123",
            domain="example.com",
            pages_analyzed=100,
            issues_found=[],
            score=85,
            generated_at=datetime.utcnow(),
        )
        assert audit.score == 85
        assert audit.pages_analyzed == 100

    def test_link_graph_creation(self):
        """Test creating link graphs."""
        graph = LinkGraph(domain="example.com")
        assert graph.domain == "example.com"

    def test_link_graph_add_link(self):
        """Test adding links to graph."""
        graph = LinkGraph(domain="example.com")
        graph.add_internal_link("/page1", "/page2")
        assert len(graph.internal_links) == 1

    def test_search_visibility_creation(self):
        """Test creating search visibility records."""
        visibility = SearchVisibility(
            tracking_id="track-123",
            domain="example.com",
            keywords_tracked=["python", "tutorial"],
            rankings={"python": 5, "tutorial": 12},
            estimated_traffic=5000,
            date=datetime.utcnow(),
        )
        assert visibility.domain == "example.com"
        assert visibility.rankings["python"] == 5

    def test_content_optimizer_creation(self):
        """Test content optimizer creation."""
        optimizer = ContentOptimizer()
        assert optimizer is not None

    def test_content_optimizer_optimize(self):
        """Test content optimization."""
        optimizer = ContentOptimizer()
        content = "This is a basic article about Python programming."
        keywords = ["python", "programming", "tutorial"]

        optimized = optimizer.optimize(content, keywords)
        assert optimized is not None

    def test_metadata_optimizer_creation(self):
        """Test metadata optimizer creation."""
        optimizer = MetadataOptimizer()
        assert optimizer is not None

    def test_metadata_optimizer_optimize(self):
        """Test metadata optimization."""
        optimizer = MetadataOptimizer()
        metadata = {"title": "Home", "description": ""}
        optimized = optimizer.optimize(metadata, keyword="python")
        assert optimized is not None

    def test_structured_data_generator_creation(self):
        """Test structured data generator creation."""
        generator = StructuredDataGenerator()
        assert generator is not None

    def test_structured_data_generator_generate(self):
        """Test generating structured data."""
        generator = StructuredDataGenerator()
        data = generator.generate_article(
            title="Test Article",
            author="John Doe",
            date_published=datetime.utcnow(),
        )
        assert "@context" in data
        assert data["@type"] == "Article"

    def test_technical_seo_creation(self):
        """Test technical SEO checker creation."""
        technical = TechnicalSEO()
        assert technical is not None

    def test_technical_seo_audit_performance(self):
        """Test performance audit."""
        technical = TechnicalSEO()
        metrics = {
            "lcp": 2.5,  # Largest Contentful Paint
            "fid": 50,  # First Input Delay
            "cls": 0.1,  # Cumulative Layout Shift
        }
        result = technical.audit_performance(metrics)
        assert result.passed  # Good scores

    def test_keyword_research_creation(self):
        """Test keyword research tool creation."""
        research = KeywordResearch()
        assert research is not None

    def test_seo_engine_creation(self):
        """Test SEO engine creation."""
        engine = SEOEngine()
        assert engine is not None

    def test_seo_engine_audit_page(self):
        """Test auditing a page."""
        engine = SEOEngine()
        html = """
        <html>
        <head><title>Test Page</title></head>
        <body><h1>Hello World</h1></body>
        </html>
        """
        result = engine.audit_page("https://example.com", html)
        assert result is not None


@pytest.mark.unit
class TestDesignTokenRegistry:
    """Tests for core.design_token_registry module."""

    def test_design_token_value_creation(self):
        """Test creating design token values."""
        value = DesignTokenValue(
            raw="#FF5733",
            resolved="#FF5733",
            type="color",
            references=[],
        )
        assert value.raw == "#FF5733"
        assert value.type == "color"

    def test_design_token_creation(self):
        """Test creating design tokens."""
        token = DesignToken(
            id="color-primary",
            name="Primary Color",
            category=DesignTokenCategory.COLOR,
            value=DesignTokenValue("#FF5733", "#FF5733", "color", []),
            description="The primary brand color",
            usage_guidelines="Use for CTAs and important elements",
        )
        assert token.id == "color-primary"
        assert token.category == DesignTokenCategory.COLOR

    def test_design_token_category_enum(self):
        """Test design token category enum values."""
        assert DesignTokenCategory.COLOR.value == "color"
        assert DesignTokenCategory.TYPOGRAPHY.value == "typography"
        assert DesignTokenCategory.SPACING.value == "spacing"
        assert DesignTokenCategory.SHADOW.value == "shadow"
        assert DesignTokenCategory.BORDER.value == "border"
        assert DesignTokenCategory.OPACITY.value == "opacity"
        assert DesignTokenCategory.Z_INDEX.value == "z_index"
        assert DesignTokenCategory.BREAKPOINT.value == "breakpoint"

    def test_token_reference_creation(self):
        """Test creating token references."""
        ref = TokenReference(
            source_token="color-primary",
            target_token="color-primary-dark",
            relationship="alias",
        )
        assert ref.source_token == "color-primary"
        assert ref.relationship == "alias"

    def test_design_token_registry_creation(self):
        """Test design token registry creation."""
        registry = DesignTokenRegistry()
        assert len(registry.tokens) == 0

    def test_design_token_registry_register(self):
        """Test registering design tokens."""
        registry = DesignTokenRegistry()
        token = DesignToken(
            "spacing-md",
            "Medium Spacing",
            DesignTokenCategory.SPACING,
            DesignTokenValue("16px", "16px", "dimension", []),
            "Medium spacing",
            "",
        )
        registry.register(token)
        assert len(registry.tokens) == 1

    def test_design_token_registry_get(self):
        """Test getting tokens by ID."""
        registry = DesignTokenRegistry()
        token = DesignToken(
            "color-primary",
            "Primary",
            DesignTokenCategory.COLOR,
            DesignTokenValue("#FF5733", "#FF5733", "color", []),
            "",
            "",
        )
        registry.register(token)

        retrieved = registry.get("color-primary")
        assert retrieved is not None
        assert retrieved.id == "color-primary"

    def test_design_token_registry_get_by_category(self):
        """Test getting tokens by category."""
        registry = DesignTokenRegistry()
        registry.register(
            DesignToken(
                "color-1", "C1", DesignTokenCategory.COLOR, DesignTokenValue("#F00", "#F00", "color", []), "", ""
            )
        )
        registry.register(
            DesignToken(
                "color-2", "C2", DesignTokenCategory.COLOR, DesignTokenValue("#0F0", "#0F0", "color", []), "", ""
            )
        )
        registry.register(
            DesignToken(
                "space-1", "S1", DesignTokenCategory.SPACING, DesignTokenValue("16px", "16px", "dimension", []), "", ""
            )
        )

        colors = registry.get_by_category(DesignTokenCategory.COLOR)
        assert len(colors) == 2

    def test_design_token_registry_resolve(self):
        """Test resolving token values."""
        registry = DesignTokenRegistry()
        registry.register(
            DesignToken(
                "base-color",
                "Base",
                DesignTokenCategory.COLOR,
                DesignTokenValue("#FF5733", "#FF5733", "color", []),
                "",
                "",
            )
        )
        # Register token that references base
        registry.register(
            DesignToken(
                "derived-color",
                "Derived",
                DesignTokenCategory.COLOR,
                DesignTokenValue("{base-color}", "", "color", [TokenReference("base-color", "derived-color", "alias")]),
                "",
                "",
            )
        )

        resolved = registry.resolve("derived-color")
        assert resolved == "#FF5733"


@pytest.mark.unit
class TestEngineOutputs:
    """Tests for core.engine_outputs module."""

    def test_output_format_enum(self):
        """Test output format enum values."""
        assert OutputFormat.JSON.value == "json"
        assert OutputFormat.XML.value == "xml"
        assert OutputFormat.YAML.value == "yaml"
        assert OutputFormat.MARKDOWN.value == "markdown"
        assert OutputFormat.HTML.value == "html"
        assert OutputFormat.TEXT.value == "text"

    def test_output_metadata_creation(self):
        """Test creating output metadata."""
        meta = OutputMetadata(
            output_id="out-123",
            format=OutputFormat.JSON,
            encoding="utf-8",
            timestamp=datetime.utcnow(),
            source="seo_engine",
            version="1.0.0",
        )
        assert meta.format == OutputFormat.JSON
        assert meta.encoding == "utf-8"

    def test_engine_output_creation(self):
        """Test creating engine outputs."""
        output = EngineOutput(
            output_id="out-123",
            data={"result": "success", "score": 85},
            metadata=OutputMetadata(
                "out-123",
                OutputFormat.JSON,
                "utf-8",
                datetime.utcnow(),
                "test_engine",
                "1.0.0",
            ),
            schema={"type": "object"},
        )
        assert output.output_id == "out-123"
        assert output.data["score"] == 85

    def test_output_validation_creation(self):
        """Test creating output validation."""
        validation = OutputValidation(
            output_id="out-123",
            is_valid=True,
            errors=[],
            warnings=["Field 'extra' is not in schema"],
        )
        assert validation.is_valid
        assert len(validation.warnings) == 1

    def test_output_processor_creation(self):
        """Test output processor creation."""
        processor = OutputProcessor()
        assert processor is not None

    def test_output_processor_serialize(self):
        """Test output serialization."""
        processor = OutputProcessor()
        output = EngineOutput(
            "out-1",
            {"key": "value"},
            OutputMetadata("out-1", OutputFormat.JSON, "utf-8", datetime.utcnow(), "test", "1.0.0"),
            {},
        )

        serialized = processor.serialize(output)
        assert isinstance(serialized, str)
        assert '"key": "value"' in serialized

    def test_output_processor_validate(self):
        """Test output validation."""
        processor = OutputProcessor()
        output = EngineOutput(
            "out-1",
            {"name": "test", "value": 42},
            OutputMetadata("out-1", OutputFormat.JSON, "utf-8", datetime.utcnow(), "test", "1.0.0"),
            {"type": "object", "properties": {"name": {"type": "string"}, "value": {"type": "number"}}},
        )

        validation = processor.validate(output)
        assert validation.is_valid
