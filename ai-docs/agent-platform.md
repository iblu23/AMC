# Multi-Agent Platform

## Overview

The platform includes a server-side multi-agent orchestration layer for marketing, automation, retrieval-augmented workflows, and data operations.

### Agents

- Planner Agent — task decomposition and workflow graph assignment
- Researcher Agent — source validation and authority checks
- RAG / Knowledge Agent — memory retrieval and vector-sync preparation
- Coder / Executor Agent — allow-listed webhook and connector execution
- Reviewer Agent — approval gate for quality, safety, and compliance
- Memory Agent — runtime context persistence plus vector-sync payloads
- Monitor Agent — latency, approval, and anomaly tracking

## Route

- `GET /api/ai/agents` — environment snapshot, integrations, startup checklist
- `POST /api/ai/agents` — execute a multi-agent workflow end to end

## Connector Model

External systems are integrated through env-driven connectors so the platform can ship without hard-coded vendor SDK dependencies.

### LLM connectors

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `MISTRAL_API_KEY`
- `FALCON_API_KEY`
- `FALCON_BASE_URL`

### Vector ingestion endpoints

- `PINECONE_INGEST_URL`
- `WEAVIATE_INGEST_URL`
- `CHROMADB_INGEST_URL`
- `LLAMAINDEX_INGEST_URL`

### Automation connectors

- `N8N_WEBHOOK_URL`
- `MAKE_WEBHOOK_URL`
- `ZAPIER_WEBHOOK_URL`
- `WORKBEAVER_WEBHOOK_URL`
- `FLOWHUNT_WEBHOOK_URL`

### Browser connectors

- `PLAYWRIGHT_RUNNER_URL`
- `PUPPETEER_RUNNER_URL`
- `SELENIUM_GRID_URL`

### API gateways

- `GOOGLE_WORKSPACE_GATEWAY_URL`
- `SLACK_GATEWAY_URL`
- `NOTION_GATEWAY_URL`
- `EXCEL_GATEWAY_URL`
- `PAYMENT_GATEWAY_URL`
- `EMR_GATEWAY_URL`

### Monitoring and safety connectors

- `LANGSMITH_ENDPOINT`
- `PROMETHEUS_PUSHGATEWAY_URL`
- `GRAFANA_ANNOTATIONS_URL`
- `NEMO_GUARDRAILS_URL`
- `MCP_GATEWAY_URL`
- `HITL_REVIEW_URL`

## Runtime Guarantees

- Structured inter-agent messages for every stage
- Reviewer approval gate before completion
- Prompt-injection validation on incoming task payloads
- Shared AMC logging for all orchestration runs
- Runtime memory persistence with optional vector sync when endpoints are configured
