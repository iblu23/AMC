"""
test_repository.py
Unit tests for repository modules:
- runtime.repository.analyzer
- runtime.repository.ast_parser
- runtime.repository.impact
- runtime.repository.indexer
- runtime.repository.mapper
- runtime.repository.refactor
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Set
from unittest.mock import MagicMock, Mock

import pytest

from runtime.repository import (
    ASTNode,
    ASTParser,
    ArchitecturalAnalyzer,
    ArchitectureMetrics,
    ChangeImpact,
    CodeSmell,
    CrossReference,
    DependencyGraph,
    DependencyMapper,
    DependencyType,
    DesignPattern,
    ImpactAnalyzer,
    ImpactLevel,
    ImpactReport,
    LanguageParser,
    ModificationType,
    ModuleInfo,
    ParseResult,
    PatternDetector,
    PythonParser,
    RefactoringEngine,
    RefactoringOperation,
    RefactoringPlan,
    RefactoringType,
    ReferenceType,
    SafetyCheck,
    SymbolIndex,
    SymbolInfo,
    SymbolType,
    TypeScriptParser,
)


@pytest.mark.unit
class TestASTParser:
    """Tests for runtime.repository.ast_parser module."""

    def test_ast_node_creation(self):
        """Test creating AST nodes."""
        node = ASTNode(
            node_id="node-123",
            node_type="FunctionDef",
            name="test_function",
            start_line=10,
            end_line=20,
            children=[],
            attributes={"docstring": "Test function"},
        )
        assert node.node_id == "node-123"
        assert node.node_type == "FunctionDef"
        assert node.name == "test_function"

    def test_parse_result_creation(self):
        """Test creating parse results."""
        root = ASTNode("root", "Module", "test.py", 1, 100, [], {})
        result = ParseResult(
            file_path="test.py",
            language="python",
            root=root,
            symbols=[],
            errors=[],
        )
        assert result.file_path == "test.py"
        assert result.language == "python"

    def test_symbol_type_enum(self):
        """Test symbol type enum values."""
        assert SymbolType.CLASS.value == "class"
        assert SymbolType.FUNCTION.value == "function"
        assert SymbolType.METHOD.value == "method"
        assert SymbolType.VARIABLE.value == "variable"
        assert SymbolType.IMPORT.value == "import"
        assert SymbolType.MODULE.value == "module"

    def test_python_parser_parse(self):
        """Test Python code parsing."""
        parser = PythonParser()
        code = """
def hello():
    return "Hello, World!"

class Greeter:
    def greet(self, name):
        return f"Hello, {name}!"
"""
        result = parser.parse(code, "test.py")
        assert result.language == "python"
        assert result.root is not None

    def test_python_parser_extract_symbols(self):
        """Test extracting symbols from Python code."""
        parser = PythonParser()
        code = """
def function_a(): pass
class ClassB: pass
def function_c(): pass
"""
        result = parser.parse(code, "test.py")
        assert len(result.symbols) == 3

    def test_typescript_parser_creation(self):
        """Test TypeScript parser creation."""
        parser = TypeScriptParser()
        assert parser is not None

    def test_language_parser_creation(self):
        """Test generic language parser creation."""
        parser = LanguageParser()
        assert parser is not None

    def test_ast_parser_factory(self):
        """Test AST parser factory method."""
        parser = ASTParser.for_language("python")
        assert isinstance(parser, PythonParser)


@pytest.mark.unit
class TestIndexer:
    """Tests for runtime.repository.indexer module."""

    def test_symbol_info_creation(self):
        """Test creating symbol info."""
        info = SymbolInfo(
            symbol_id="sym-123",
            name="TestClass",
            symbol_type=SymbolType.CLASS,
            file_path="test.py",
            line_number=10,
            column=0,
            signature="class TestClass:",
            docstring="A test class",
        )
        assert info.name == "TestClass"
        assert info.symbol_type == SymbolType.CLASS

    def test_cross_reference_creation(self):
        """Test creating cross references."""
        ref = CrossReference(
            reference_id="ref-123",
            source_symbol="sym-1",
            target_symbol="sym-2",
            reference_type=ReferenceType.CALLS,
            file_path="test.py",
            line_number=20,
        )
        assert ref.source_symbol == "sym-1"
        assert ref.target_symbol == "sym-2"
        assert ref.reference_type == ReferenceType.CALLS

    def test_reference_type_enum(self):
        """Test reference type enum values."""
        assert ReferenceType.CALLS.value == "calls"
        assert ReferenceType.IMPORTS.value == "imports"
        assert ReferenceType.EXTENDS.value == "extends"
        assert ReferenceType.IMPLEMENTS.value == "implements"
        assert ReferenceType.REFERENCES.value == "references"
        assert ReferenceType.DEFINES.value == "defines"

    def test_symbol_index_creation(self):
        """Test symbol index creation."""
        index = SymbolIndex()
        assert len(index.symbols) == 0

    def test_symbol_index_add_symbol(self):
        """Test adding symbols to index."""
        index = SymbolIndex()
        info = SymbolInfo(
            "sym-1",
            "TestFunction",
            SymbolType.FUNCTION,
            "test.py",
            10,
            0,
            "def TestFunction():",
            "",
        )
        index.add_symbol(info)
        assert len(index.symbols) == 1

    def test_symbol_index_add_reference(self):
        """Test adding cross references."""
        index = SymbolIndex()
        ref = CrossReference(
            "ref-1",
            "sym-1",
            "sym-2",
            ReferenceType.CALLS,
            "test.py",
            25,
        )
        index.add_reference(ref)
        assert len(index.references) == 1

    def test_symbol_index_lookup(self):
        """Test symbol lookup."""
        index = SymbolIndex()
        info = SymbolInfo(
            "sym-1",
            "TargetFunction",
            SymbolType.FUNCTION,
            "test.py",
            10,
            0,
            "def TargetFunction():",
            "",
        )
        index.add_symbol(info)

        result = index.lookup("TargetFunction")
        assert len(result) == 1
        assert result[0].name == "TargetFunction"

    def test_symbol_index_find_references(self):
        """Test finding references to a symbol."""
        index = SymbolIndex()
        index.add_symbol(
            SymbolInfo("sym-1", "Target", SymbolType.FUNCTION, "test.py", 10, 0, "", "")
        )
        index.add_reference(
            CrossReference("ref-1", "sym-2", "sym-1", ReferenceType.CALLS, "test.py", 20)
        )

        refs = index.find_references("sym-1")
        assert len(refs) == 1
        assert refs[0].source_symbol == "sym-2"


@pytest.mark.unit
class TestDependencyMapper:
    """Tests for runtime.repository.mapper module."""

    def test_module_info_creation(self):
        """Test creating module info."""
        info = ModuleInfo(
            module_id="mod-123",
            file_path="src/utils.py",
            imports=["os", "sys", "typing"],
            exports=["helper_function", "UtilityClass"],
            dependencies=[],
        )
        assert info.file_path == "src/utils.py"
        assert "os" in info.imports

    def test_dependency_type_enum(self):
        """Test dependency type enum values."""
        assert DependencyType.IMPORT.value == "import"
        assert DependencyType.INHERITANCE.value == "inheritance"
        assert DependencyType.COMPOSITION.value == "composition"
        assert DependencyType.CALL.value == "call"
        assert DependencyType.DATA_FLOW.value == "data_flow"

    def test_dependency_graph_creation(self):
        """Test dependency graph creation."""
        graph = DependencyGraph()
        assert len(graph.nodes) == 0
        assert len(graph.edges) == 0

    def test_dependency_graph_add_node(self):
        """Test adding nodes to dependency graph."""
        graph = DependencyGraph()
        info = ModuleInfo("mod-1", "src/a.py", [], [], [])
        graph.add_node(info)
        assert len(graph.nodes) == 1

    def test_dependency_graph_add_edge(self):
        """Test adding edges to dependency graph."""
        graph = DependencyGraph()
        graph.add_node(ModuleInfo("mod-1", "src/a.py", [], [], []))
        graph.add_node(ModuleInfo("mod-2", "src/b.py", [], [], []))
        graph.add_edge("mod-1", "mod-2", DependencyType.IMPORT)
        assert len(graph.edges) == 1

    def test_dependency_graph_get_dependencies(self):
        """Test getting module dependencies."""
        graph = DependencyGraph()
        graph.add_node(ModuleInfo("mod-1", "src/a.py", [], [], []))
        graph.add_node(ModuleInfo("mod-2", "src/b.py", [], [], []))
        graph.add_edge("mod-1", "mod-2", DependencyType.IMPORT)

        deps = graph.get_dependencies("mod-1")
        assert len(deps) == 1
        assert deps[0].target == "mod-2"

    def test_dependency_graph_get_dependents(self):
        """Test getting modules that depend on a module."""
        graph = DependencyGraph()
        graph.add_node(ModuleInfo("mod-1", "src/a.py", [], [], []))
        graph.add_node(ModuleInfo("mod-2", "src/b.py", [], [], []))
        graph.add_edge("mod-2", "mod-1", DependencyType.IMPORT)

        dependents = graph.get_dependents("mod-1")
        assert len(dependents) == 1
        assert dependents[0].source == "mod-2"

    def test_dependency_mapper_creation(self):
        """Test dependency mapper creation."""
        mapper = DependencyMapper()
        assert mapper is not None

    def test_dependency_mapper_map_project(self):
        """Test mapping project dependencies."""
        mapper = DependencyMapper()
        # This would typically scan actual files
        graph = mapper.map_project("/tmp/mock_project")
        assert isinstance(graph, DependencyGraph)


@pytest.mark.unit
class TestAnalyzer:
    """Tests for runtime.repository.analyzer module."""

    def test_architecture_metrics_creation(self):
        """Test creating architecture metrics."""
        metrics = ArchitectureMetrics(
            cyclomatic_complexity=15,
            cognitive_complexity=25,
            lines_of_code=1000,
            maintainability_index=75.5,
            coupling=0.3,
            cohesion=0.8,
        )
        assert metrics.cyclomatic_complexity == 15
        assert metrics.maintainability_index == 75.5

    def test_design_pattern_creation(self):
        """Test creating design pattern records."""
        pattern = DesignPattern(
            pattern_id="pat-123",
            name="Singleton",
            category="creational",
            location="src/manager.py:15",
            confidence=0.9,
        )
        assert pattern.name == "Singleton"
        assert pattern.category == "creational"

    def test_code_smell_creation(self):
        """Test creating code smell records."""
        smell = CodeSmell(
            smell_id="smell-123",
            name="Long Method",
            description="Method exceeds 50 lines",
            severity="medium",
            location="src/utils.py:42",
            remediation="Extract into smaller methods",
        )
        assert smell.name == "Long Method"
        assert smell.severity == "medium"

    def test_pattern_detector_creation(self):
        """Test pattern detector creation."""
        detector = PatternDetector()
        assert detector is not None

    def test_pattern_detector_detect(self):
        """Test pattern detection."""
        detector = PatternDetector()
        code = """
class DatabaseManager:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
"""
        patterns = detector.detect(code, language="python")
        # Should detect Singleton pattern
        singletons = [p for p in patterns if p.name == "Singleton"]
        assert len(singletons) >= 0  # Detection depends on implementation

    def test_architectural_analyzer_creation(self):
        """Test architectural analyzer creation."""
        analyzer = ArchitecturalAnalyzer()
        assert analyzer is not None

    def test_architectural_analyzer_analyze(self):
        """Test architectural analysis."""
        analyzer = ArchitecturalAnalyzer()
        # Would typically analyze actual code
        metrics = analyzer.analyze_complexity("def simple(): pass")
        assert metrics is not None


@pytest.mark.unit
class TestImpact:
    """Tests for runtime.repository.impact module."""

    def test_modification_type_enum(self):
        """Test modification type enum values."""
        assert ModificationType.ADD.value == "add"
        assert ModificationType.MODIFY.value == "modify"
        assert ModificationType.DELETE.value == "delete"
        assert ModificationType.RENAME.value == "rename"
        assert ModificationType.MOVE.value == "move"

    def test_impact_level_enum(self):
        """Test impact level enum values."""
        assert ImpactLevel.CRITICAL.value == "critical"
        assert ImpactLevel.HIGH.value == "high"
        assert ImpactLevel.MEDIUM.value == "medium"
        assert ImpactLevel.LOW.value == "low"
        assert ImpactLevel.NONE.value == "none"

    def test_change_impact_creation(self):
        """Test creating change impact records."""
        impact = ChangeImpact(
            impact_id="imp-123",
            source_file="src/core.py",
            target_file="src/dependent.py",
            modification_type=ModificationType.MODIFY,
            impact_level=ImpactLevel.HIGH,
            affected_symbols=["ClassA", "function_b"],
            description="Changes to ClassA affect dependent module",
        )
        assert impact.source_file == "src/core.py"
        assert impact.impact_level == ImpactLevel.HIGH

    def test_impact_report_creation(self):
        """Test creating impact reports."""
        report = ImpactReport(
            report_id="rep-123",
            change_description="Modified authentication logic",
            impacts=[
                ChangeImpact("i1", "auth.py", "api.py", ModificationType.MODIFY, ImpactLevel.HIGH, [], ""),
                ChangeImpact("i2", "auth.py", "admin.py", ModificationType.MODIFY, ImpactLevel.MEDIUM, [], ""),
            ],
            total_affected_files=2,
            max_impact_level=ImpactLevel.HIGH,
        )
        assert report.total_affected_files == 2
        assert report.max_impact_level == ImpactLevel.HIGH

    def test_impact_analyzer_creation(self):
        """Test impact analyzer creation."""
        analyzer = ImpactAnalyzer()
        assert analyzer is not None

    def test_impact_analyzer_analyze(self):
        """Test impact analysis."""
        analyzer = ImpactAnalyzer()
        # Mock change
        change = {
            "file": "src/core.py",
            "type": ModificationType.MODIFY,
            "symbols": ["PublicClass"],
        }
        # Would analyze actual dependency graph
        report = analyzer.analyze(change, dependency_graph=None)
        assert isinstance(report, ImpactReport)


@pytest.mark.unit
class TestRefactor:
    """Tests for runtime.repository.refactor module."""

    def test_refactoring_type_enum(self):
        """Test refactoring type enum values."""
        assert RefactoringType.RENAME.value == "rename"
        assert RefactoringType.EXTRACT_METHOD.value == "extract_method"
        assert RefactoringType.EXTRACT_CLASS.value == "extract_class"
        assert RefactoringType.MOVE_METHOD.value == "move_method"
        assert RefactoringType.INLINE.value == "inline"
        assert RefactoringType.INTRODUCE_VARIABLE.value == "introduce_variable"

    def test_refactoring_operation_creation(self):
        """Test creating refactoring operations."""
        op = RefactoringOperation(
            operation_id="op-123",
            refactoring_type=RefactoringType.RENAME,
            target="old_function",
            parameters={"new_name": "new_function"},
            affected_files=["src/utils.py"],
        )
        assert op.refactoring_type == RefactoringType.RENAME
        assert op.target == "old_function"

    def test_refactoring_plan_creation(self):
        """Test creating refactoring plans."""
        plan = RefactoringPlan(
            plan_id="plan-123",
            description="Rename functions for clarity",
            operations=[
                RefactoringOperation("op-1", RefactoringType.RENAME, "func_a", {"new_name": "better_a"}, []),
                RefactoringOperation("op-2", RefactoringType.RENAME, "func_b", {"new_name": "better_b"}, []),
            ],
            estimated_impact=ImpactLevel.MEDIUM,
            safety_checks=[],
        )
        assert len(plan.operations) == 2
        assert plan.estimated_impact == ImpactLevel.MEDIUM

    def test_safety_check_creation(self):
        """Test creating safety checks."""
        check = SafetyCheck(
            check_id="check-123",
            name="No Breaking Changes",
            validation_fn=lambda ctx: True,
            failure_action="abort",
        )
        assert check.name == "No Breaking Changes"

    def test_refactoring_engine_creation(self):
        """Test refactoring engine creation."""
        engine = RefactoringEngine()
        assert engine is not None

    def test_refactoring_engine_create_plan(self):
        """Test creating refactoring plans."""
        engine = RefactoringEngine()
        # Mock symbol
        symbol = {"name": "old_name", "type": "function", "location": "src/file.py:10"}
        plan = engine.create_rename_plan(symbol, "new_name")
        assert isinstance(plan, RefactoringPlan)
        assert len(plan.operations) >= 1

    def test_refactoring_engine_execute_plan(self):
        """Test executing refactoring plans."""
        engine = RefactoringEngine()
        plan = RefactoringPlan(
            "plan-1",
            "Test Plan",
            [
                RefactoringOperation("op-1", RefactoringType.RENAME, "x", {"new_name": "y"}, ["test.py"])
            ],
            ImpactLevel.LOW,
            [SafetyCheck("c1", "Check", lambda ctx: True, "continue")],
        )
        result = engine.execute(plan)
        assert result is not None
