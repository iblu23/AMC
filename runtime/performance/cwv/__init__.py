"""System 10: Core Web Vitals measurement and optimization."""

from runtime.performance.cwv.lcp import LCPAnalyzer
from runtime.performance.cwv.cls import CLSAnalyzer
from runtime.performance.cwv.ttfb import TTFBAnalyzer
from runtime.performance.cwv.optimizer import WebVitalsOptimizer

__all__ = ["LCPAnalyzer", "CLSAnalyzer", "TTFBAnalyzer", "WebVitalsOptimizer"]
