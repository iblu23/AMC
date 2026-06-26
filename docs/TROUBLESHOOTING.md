# 21-System Mesh Troubleshooting Guide

## Quick Diagnostics

### System Status Check

```bash
# Run full diagnostic
python -m runtime.diagnostics

# Output:
# ✓ Database connectivity
# ✓ Memory store
# ✓ Agent registry (16 agents)
# ✓ Validation pipeline
# ✓ Health checks
```

## Common Issues

### Issue: "No agents available"

**Symptoms:** Tasks fail with "No agents registered"

**Diagnosis:**
```python
from runtime.agents import get_registry
registry = get_registry()
print(f"Agents: {registry.agent_count}")
print(f"List: {registry.list_agents()}")
```

**Solutions:**
1. Check agent discovery:
   ```python
   registry._discover_agents()
   ```

2. Manual registration:
   ```python
   from runtime.agents import EngineeringAgent
   registry.register(EngineeringAgent())
   ```

3. Verify agent files exist:
   ```bash
   ls runtime/agents/core/*.py
   ls runtime/agents/specialists/*.py
   ```

### Issue: "Validation pipeline blocking all code"

**Symptoms:** All code submissions fail validation

**Diagnosis:**
```python
from runtime.validation import ValidationPipeline
pipeline = ValidationPipeline.create_default()
result = pipeline.run({"content": "print('test')", "file_path": "test.py"})
print(result.to_dict())
```

**Solutions:**
1. Check severity thresholds in pipeline config
2. Review validation rules for false positives
3. Temporarily disable blocking (not recommended for production)

### Issue: "High memory usage"

**Symptoms:** Memory growing continuously, OOM errors

**Diagnosis:**
```python
import psutil
print(f"Memory: {psutil.virtual_memory().percent}%")

# Check cache sizes
from runtime.cache import CacheManager
print(cache.get_stats())
```

**Solutions:**
1. Reduce cache size:
   ```python
   cache = CacheManager(max_size=500)  # Down from 1000
   ```

2. Enable TTL on all entries:
   ```python
   cache.set(key, value, ttl_seconds=300)
   ```

3. Force cleanup:
   ```python
   cache.cleanup_expired()
   cache.clear()  # Nuclear option
   ```

### Issue: "Slow execution times"

**Symptoms:** Tasks taking > 5s when normally < 1s

**Diagnosis:**
```python
from runtime.monitoring import MetricsCollector
metrics = MetricsCollector()
stats = metrics.get_histogram_stats("execution_duration_ms")
print(f"P95: {stats['p95']}ms, P99: {stats['p99']}ms")
```

**Solutions:**
1. Check agent availability:
   - Agents may be overloaded
   - Consider increasing `max_concurrent_tasks`

2. Enable caching:
   ```python
   from runtime.cache import CacheManager
   cache = CacheManager()
   result = cache.get_or_compute(key, compute_fn, ttl=300)
   ```

3. Check database performance:
   ```bash
   # Slow query log
   grep "slow query" /var/log/postgresql/postgresql-*.log
   ```

### Issue: "Health check fails"

**Symptoms:** /health returns 503, Kubernetes restarts pods

**Diagnosis:**
```bash
curl -s http://localhost:8080/health | jq '.checks'
```

**Solutions:**
1. Check individual components:
   - Database connectivity
   - Memory store responsive
   - Agents initialized

2. Increase check timeouts:
   ```python
   from runtime.health import HealthChecker
   # Adjust check implementations for longer timeouts
   ```

3. Check resource limits:
   ```bash
   kubectl top pods -n amc-mesh
   ```

### Issue: "Metrics not appearing in Prometheus"

**Symptoms:** Empty or missing metrics

**Diagnosis:**
```bash
curl -s http://localhost:9090/metrics | head -20
```

**Solutions:**
1. Verify metrics collection is enabled
2. Check metrics aren't being filtered
3. Restart metrics exporter

### Issue: "Alerts not firing"

**Symptoms:** Expected alerts not triggering

**Diagnosis:**
```python
from runtime.monitoring import AlertManager
alerts = AlertManager()
print(f"Active: {len(alerts.get_active_alerts())}")
print(f"Rules: {len(alerts._rules)}")
```

**Solutions:**
1. Check alert rules are loaded:
   ```python
   alerts.create_default_rules()
   ```

2. Verify notification channels:
   ```python
   print(alerts._channels)
   ```

3. Check thresholds aren't too high

## Debugging Tools

### Enable Debug Logging

```python
from runtime.logging import StructuredLogger
logger = StructuredLogger("debug", min_level=LogLevel.DEBUG)
```

### Trace Execution

```python
# Add to code
import time
start = time.time()
# ... operation ...
print(f"Duration: {time.time() - start:.3f}s")
```

### Memory Profiling

```python
import tracemalloc
tracemalloc.start()

# ... run operation ...

snapshot = tracemalloc.take_snapshot()
top_stats = snapshot.statistics('lineno')
for stat in top_stats[:10]:
    print(stat)
```

## Log Analysis

### Find Errors

```bash
# JSON logs
grep '"level": "error"' /var/log/amc-mesh/app.log | jq .

# With correlation ID
grep "correlation_id: abc-123" /var/log/amc-mesh/app.log
```

### Performance Analysis

```bash
# Find slow operations
grep "duration_ms" /var/log/amc-mesh/app.log | \
  jq 'select(.extra.duration_ms > 5000)'
```

## Recovery Procedures

### Full System Restart

```bash
# 1. Drain connections
kubectl drain <node> --ignore-daemonsets

# 2. Restart deployment
kubectl rollout restart deployment/amc-mesh -n amc-mesh

# 3. Verify
kubectl wait --for=condition=ready pod -l app=amc-mesh -n amc-mesh --timeout=60s

# 4. Health check
curl -sf http://localhost:8080/health/ready || exit 1
```

### Database Recovery

```bash
# If database is corrupted
# 1. Stop service
systemctl stop amc-mesh

# 2. Restore from backup
pg_restore -d $AMC_DATABASE_URL backup.dump

# 3. Restart
systemctl start amc-mesh
```

## Getting Help

### Information to Include in Bug Report

1. **System version:** `python -c "from runtime import __version__; print(__version__)"`
2. **Environment:** `uname -a`, Python version
3. **Logs:** Last 100 lines of relevant logs
4. **Configuration:** `cat .env | grep -v SECRET`
5. **Health status:** `curl -s http://localhost:8080/health`

### Emergency Contacts

- Slack: #support
- Email: support@company.com
- On-call: oncall@company.com (P1 only)
