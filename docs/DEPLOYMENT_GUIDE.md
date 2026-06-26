# 21-System Mesh Deployment Guide

## Prerequisites

- Python 3.11+
- PostgreSQL 15+ (for memory persistence)
- Redis 7+ (optional, for caching)
- Docker (optional, for containerized deployment)

## Installation

### 1. Clone Repository

```bash
git clone https://github.com/iblu/amc-vision.git
cd amc-vision
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Create `.env` file:

```bash
cp .env.example .env
```

Configure required variables:

```env
# Database
AMC_DATABASE_URL=postgresql://user:pass@localhost/amc

# Secrets
AMC_SECRET_KEY=your-secret-key

# Feature Flags
AMC_ENABLE_AGENTS=true
AMC_ENABLE_VALIDATION=true

# Monitoring
AMC_METRICS_ENABLED=true
AMC_HEALTH_PORT=8080
```

### 4. Database Setup

```bash
python -m runtime.db.migrate
```

## Deployment Options

### Docker Deployment

```bash
# Build image
docker build -t amc-mesh:latest .

# Run container
docker run -d \
  --name amc-mesh \
  -p 8080:8080 \
  -p 9090:9090 \
  --env-file .env \
  amc-mesh:latest
```

### Kubernetes Deployment

```bash
# Apply manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml

# Verify
kubectl get pods -n amc-mesh
```

### Health Checks

The service exposes health endpoints:

- `/health` - Overall health status (returns 200 or 503)
- `/health/ready` - Kubernetes readiness probe
- `/health/live` - Kubernetes liveness probe
- `/metrics` - Prometheus metrics

## Configuration Reference

### Required Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `AMC_DATABASE_URL` | PostgreSQL connection string | Required |
| `AMC_SECRET_KEY` | Encryption key | Required |
| `AMC_LOG_LEVEL` | Logging level | INFO |

### Optional Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `AMC_CACHE_SIZE` | Max cache entries | 1000 |
| `AMC_CACHE_TTL` | Default cache TTL | 300 |
| `AMC_MAX_AGENTS` | Concurrent agent limit | 10 |
| `AMC_REQUEST_TIMEOUT` | Request timeout (seconds) | 120 |

## Monitoring Setup

### Prometheus

Scrape configuration:

```yaml
scrape_configs:
  - job_name: 'amc-mesh'
    static_configs:
      - targets: ['amc-mesh:9090']
```

### Grafana Dashboard

Import dashboard: `grafana/dashboards/amc-mesh.json`

### Alerts

Default alert rules are in `monitoring/alerts.yaml`.

## Scaling

### Horizontal Scaling

```bash
# Scale to 3 replicas
kubectl scale deployment amc-mesh --replicas=3 -n amc-mesh
```

### Resource Limits

Recommended limits:

```yaml
resources:
  requests:
    memory: "512Mi"
    cpu: "500m"
  limits:
    memory: "2Gi"
    cpu: "2000m"
```

## Troubleshooting

### Service Won't Start

1. Check database connection: `python -c "from runtime.db import check; check()"`
2. Verify environment variables: `python -c "from runtime.config import ProductionConfig; c = ProductionConfig(); c.load_from_env(); print(c.get_all())"`
3. Check logs: `docker logs amc-mesh`

### High Memory Usage

1. Reduce cache size: `AMC_CACHE_SIZE=500`
2. Enable memory profiling: `AMC_MEMORY_PROFILE=true`
3. Check for memory leaks in logs

### Slow Response Times

1. Enable caching: Check `runtime.cache` is configured
2. Review agent pool size: `AMC_MAX_AGENTS`
3. Check database query performance

## Security Considerations

- Use HTTPS in production
- Rotate secrets regularly
- Enable audit logging
- Use network policies in Kubernetes
- Scan Docker images for vulnerabilities

## Rollback Procedure

```bash
# Check deployment history
kubectl rollout history deployment/amc-mesh -n amc-mesh

# Rollback to previous version
kubectl rollout undo deployment/amc-mesh -n amc-mesh

# Verify rollback
kubectl get pods -n amc-mesh
```
