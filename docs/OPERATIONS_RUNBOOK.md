# 21-System Mesh Operations Runbook

## Common Operations

### Checking System Health

```bash
# Full health check
curl http://localhost:8080/health | jq .

# Check specific component
curl http://localhost:8080/health/memory

# Prometheus metrics
curl http://localhost:9090/metrics
```

### Managing Agents

```python
from runtime.agents import get_registry

# List all agents
registry = get_registry()
print(registry.list_agents())

# Check agent health
for agent_id in registry.list_agents():
    agent = registry.get(agent_id)
    health = await agent.health_check()
    print(f"{agent_id}: {health.status}")
```

### Clearing Cache

```python
from runtime.cache import CacheManager

# Clear specific cache
cache = CacheManager()
cache.clear()

# Or invalidate by pattern
cache.invalidate_pattern("agent:*")
```

## Monitoring & Alerting

### Key Metrics

| Metric | Warning | Critical | Action |
|--------|---------|----------|--------|
| `execution_duration_p95` | > 3s | > 5s | Check agent load |
| `error_rate` | > 1% | > 5% | Review logs |
| `memory_usage_percent` | > 70% | > 85% | Scale or restart |
| `active_agents` | < 3 | < 1 | Check agent health |

### Viewing Logs

```bash
# Kubernetes
kubectl logs -f deployment/amc-mesh -n amc-mesh

# Docker
docker logs -f amc-mesh

# Filter by correlation ID
grep "correlation_id: abc-123" /var/log/amc-mesh/app.log
```

## Incident Response

### Service Down

1. **Check health endpoint:**
   ```bash
   curl -s http://localhost:8080/health | jq '.status'
   ```

2. **If unhealthy, check components:**
   ```bash
   curl -s http://localhost:8080/health | jq '.checks'
   ```

3. **Review recent logs:**
   ```bash
   journalctl -u amc-mesh -n 100 --no-pager
   ```

4. **Restart if needed:**
   ```bash
   systemctl restart amc-mesh
   ```

### High Error Rate

1. **Check error rate metric:**
   ```bash
   curl -s http://localhost:9090/metrics | grep error_rate
   ```

2. **Review error logs:**
   ```bash
   grep '"level": "error"' /var/log/amc-mesh/app.log | tail -50
   ```

3. **Check validation pipeline:**
   ```python
   from runtime.validation import ValidationPipeline
   # Review validation results
   ```

### Memory Issues

1. **Check memory usage:**
   ```bash
   curl -s http://localhost:9090/metrics | grep memory_usage
   ```

2. **Force garbage collection:**
   ```python
   import gc
   gc.collect()
   ```

3. **Clear caches:**
   ```python
   from runtime.cache import CacheManager
   cache = CacheManager()
   cache.cleanup_expired()
   ```

### Agent Failures

1. **Check agent health:**
   ```python
   from runtime.agents import get_registry
   registry = get_registry()
   health = await registry.health_check_all()
   ```

2. **Restart specific agent:**
   ```python
   agent = registry.get("engineering")
   await agent.shutdown()
   await agent.initialize()
   ```

## Maintenance Tasks

### Daily

- [ ] Review health dashboard
- [ ] Check error rates
- [ ] Verify backup completion

### Weekly

- [ ] Review performance metrics
- [ ] Check disk space
- [ ] Update dependency vulnerability scan
- [ ] Review agent utilization

### Monthly

- [ ] Rotate secrets
- [ ] Full security audit
- [ ] Performance optimization review
- [ ] Capacity planning review

## Backup & Recovery

### Creating Backup

```bash
# Database backup
pg_dump $AMC_DATABASE_URL > backup_$(date +%Y%m%d).sql

# Configuration backup
tar czf config_backup.tar.gz .env k8s/
```

### Restoring from Backup

```bash
# Restore database
psql $AMC_DATABASE_URL < backup_20240101.sql

# Restart services
systemctl restart amc-mesh
```

## Escalation

### Severity Levels

- **P1 (Critical):** Service down, data loss - Page on-call immediately
- **P2 (High):** Degraded service, major feature broken - Respond within 1 hour
- **P3 (Medium):** Minor issues, workarounds available - Respond within 4 hours
- **P4 (Low):** Cosmetic issues, documentation - Respond within 24 hours

### Contact Information

- On-call: oncall@company.com
- Engineering lead: lead@company.com
- Slack: #incidents
- PagerDuty: Integration configured

## Useful Commands

```bash
# Get all pods
kubectl get pods -n amc-mesh -o wide

# Describe pod for debugging
kubectl describe pod <pod-name> -n amc-mesh

# Execute command in pod
kubectl exec -it <pod-name> -n amc-mesh -- /bin/sh

# Port forward for local debugging
kubectl port-forward svc/amc-mesh 8080:8080 -n amc-mesh
```
