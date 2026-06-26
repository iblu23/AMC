"""
runtime/repository/
Deep Repository Intelligence for the 21-System Mesh

Provides:
- AST analysis and semantic parsing
- Symbol indexing with cross-references
- Dependency mapping at multiple levels
- Architectural understanding and pattern detection
- Impact analysis for changes
- Safe refactoring framework

Architecture:
- Parser: Language-specific AST parsing
- Indexer: Symbol indexing and cross-references
- Mapper: Dependency mapping
- Analyzer: Architectural analysis
- ImpactEngine: Change impact analysis
- RefactorEngine: Safe refactoring operations
"""

from runtime.repository.analyzer import (
    ArchitecturalAnalyzer,
    ArchitectureMetrics,
    CodeSmell,
    DesignPattern,
    PatternDetector,
)
from runtime.repository.ast_parser import (
    ASTNode,
    ASTParser,
    LanguageParser,
    ParseResult,
    PythonParser,
    TypeScriptParser,
)
from runtime.repository.impact import (
    ChangeImpact,
    ImpactAnalyzer,
    ImpactLevel,
    ImpactReport,
    ModificationType,
)
from runtime.repository.indexer import (
    CrossReference,
    ReferenceType,
    SymbolIndex,
    SymbolInfo,
    SymbolType,
)
from runtime.repository.mapper import (
    DependencyGraph,
    DependencyMapper,
    DependencyType,
    ModuleInfo,
)
from runtime.repository.refactor import (
    RefactoringEngine,
    RefactoringOperation,
    RefactoringPlan,
    RefactoringType,
    SafetyCheck,
)

__all__ = [
    # AST Parsing
    "ASTParser",
    "ASTNode",
    "ParseResult",
    "LanguageParser",
    "PythonParser",
    "TypeScriptParser",
    # Indexing
    "SymbolIndex",
    "SymbolInfo",
    "SymbolType",
    "CrossReference",
    "ReferenceType",
    # Dependencies
    "DependencyMapper",
    "DependencyGraph",
    "DependencyType",
    "ModuleInfo",
    # Analysis
    "ArchitecturalAnalyzer",
    "ArchitectureMetrics",
    "PatternDetector",
    "DesignPattern",
    "CodeSmell",
    # Impact
    "ImpactAnalyzer",
    "ImpactReport",
    "ChangeImpact",
    "ImpactLevel",
    "ModificationType",
    # Refactoring
    "RefactoringEngine",
    "RefactoringPlan",
    "RefactoringOperation",
    "RefactoringType",
    "SafetyCheck",
]

__version__ = "2026.06.16"
