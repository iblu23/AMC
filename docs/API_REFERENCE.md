# 21-System Mesh API Reference

## Core Interfaces

### Agent System

#### `BaseAgent`

Abstract base class for all agents.

```python
from runtime.agents import BaseAgent

class MyAgent(BaseAgent):
    @property
    def agent_id(self) -> str:
        return "my_agent"
    
    async def execute(self, context, input_data):
        # Implementation
        pass
```

**Properties:**
- `agent_id: str` - Unique identifier
- `capabilities: List[AgentCapability]` - Agent capabilities
- `manifest: AgentManifest` - Full agent metadata

**Methods:**
- `execute(context, input_data) -> Result[AgentResult, Exception]`
- `can_handle(task_type) -> bool`
- `health_check() -> HealthStatus`

### Orchestration

#### `OrchestratorIntegration`

Main orchestration entry point.

```python
from runtime.orchestration import OrchestratorIntegration

orchestrator = OrchestratorIntegration(
    router=router,
    planner=planner,
    scheduler=scheduler,
    execution_engine=engine,
    audit_logger=audit,
    memory_store=memory,
)

result = await orchestrator.execute_task(task)
```

### Memory System

#### `MemoryStore`

Persistent memory storage.

```python
from runtime.memory import MemoryStore

store = MemoryStore()
await store.store(record)
result = await store.retrieve(record_id)
results = await store.search(query, tags=["tag1"], limit=10)
```

### Validation

#### `ValidationPipeline`

Pre-execution validation.

```python
from runtime.validation import ValidationPipeline

pipeline = ValidationPipeline.create_default("my-pipeline")
result = pipeline.validate_before_execution(code, file_path)
if result.overall_status == StageStatus.FAILED:
    # Block execution
    pass
```

## Health & Monitoring

### Health Checks

```python
from runtime.health import HealthChecker, MemoryHealthCheck

checker = HealthChecker()
checker.register(MemoryHealthCheck(memory_store))

health = await checker.check_all()
response = checker.to_http_response(health)
```

### Metrics

```python
from runtime.monitoring import MetricsCollector

metrics = MetricsCollector()
metrics.gauge("active_agents", 5)
metrics.counter("requests_total", 1)
metrics.histogram("duration_ms", 150)
```

### Alerts

```python
from runtime.monitoring import AlertManager

alerts = AlertManager()
alerts.add_rules(alerts.create_default_rules())
new_alerts = alerts.evaluate_metrics({"error_rate": 5.5})
```

## SEO & Performance Systems

### SEO Analyzer

```python
from runtime.seo import SEOAnalyzer

analyzer = SEOAnalyzer()
report = analyzer.analyze(url, html_content)
print(f"SEO Score: {report.overall_score}")
```

### Core Web Vitals

```python
from runtime.performance.cwv import WebVitalsOptimizer

optimizer = WebVitalsOptimizer()
report = optimizer.analyze_all(metrics)
print(f"LCP: {report.lcp.lcp_ms}ms")
```

## Error Handling

All operations return `Result[T, Exception]`:

```python
from runtime.interfaces import Result

result = await operation()

if result.is_ok:
    value = result.value
else:
    error = result.error
```
