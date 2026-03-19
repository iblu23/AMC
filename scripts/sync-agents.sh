#!/bin/bash
echo "Syncing agent rules, skills, and configuration..."

# Ensure target directories exist
mkdir -p .agents/rules .agents/skills .agents/agents .agents/ai-docs .agents/workflows
mkdir -p .kilocode/rules .kilocode/skills
mkdir -p .cursor/rules .cursor/skills .cursor/agents
mkdir -p .claude/rules .claude/skills .claude/agents

# 1. Sync Rules
# Copilot is the source of truth for the main rule
cp .github/copilot-instructions.md .kilocode/rules/amc.md
cp .github/copilot-instructions.md .agents/rules/amc.md

# Copy any existing rules around
cp -rn .kilocode/rules/* .agents/rules/ 2>/dev/null || true
cp -rn .cursor/rules/* .agents/rules/ 2>/dev/null || true

# 2. Sync Skills
# cursor has the skills
cp -r .cursor/skills/* .agents/skills/ 2>/dev/null || true
cp -rn .agents/skills/* .cursor/skills/ 2>/dev/null || true
cp -r .cursor/skills/* .claude/skills/ 2>/dev/null || true

# 3. Sync Agents
cp -r .cursor/agents/* .agents/agents/ 2>/dev/null || true
cp -rn .agents/agents/* .cursor/agents/ 2>/dev/null || true
cp -r .cursor/agents/* .claude/agents/ 2>/dev/null || true

# 4. Sync ai-docs
cp -r ai-docs/* .agents/ai-docs/ 2>/dev/null || true

echo "Agent configuration synced across .agents, .cursor, .kilocode, and .claude."
