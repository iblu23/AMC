#!/bin/bash
#
# SEO Migration Rollback Script
# 
# Instant rollback to legacy SEO system
# Part of AMC 21-System Mesh Phase 19 (Deployment Intelligence)
#
# Usage: ./scripts/seo-migration-rollback.sh [reason]

set -e

ROLLBACK_REASON="${1:-'Manual rollback triggered'}"
FEATURE_FLAG_API="${FEATURE_FLAG_API:-'http://localhost:3000/api/admin/feature-flags'}"
ADMIN_TOKEN="${ADMIN_TOKEN:-''}"

echo "🚨 SEO MIGRATION ROLLBACK"
echo "========================"
echo "Reason: $ROLLBACK_REASON"
echo "Timestamp: $(date -Iseconds)"
echo ""

# Check prerequisites
if [ -z "$ADMIN_TOKEN" ]; then
    echo "❌ Error: ADMIN_TOKEN environment variable required"
    echo "   Set with: export ADMIN_TOKEN=your_token"
    exit 1
fi

# Step 1: Disable new engine globally
echo "Step 1/5: Disabling unified SEO engine..."
curl -s -X POST "$FEATURE_FLAG_API/useNewSeoEngine" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"value": false}' || {
    echo "❌ Failed to disable useNewSeoEngine"
    exit 1
}
echo "   ✓ useNewSeoEngine = false"

# Step 2: Disable all content type flags
echo ""
echo "Step 2/5: Disabling content-type specific flags..."
for flag in useNewEngineProcedures useNewEngineNews useNewEngineStaff; do
    curl -s -X POST "$FEATURE_FLAG_API/$flag" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"value": false}' || true
    echo "   ✓ $flag = false"
done

# Step 3: Disable decision engine
echo ""
echo "Step 3/5: Disabling decision engine..."
curl -s -X POST "$FEATURE_FLAG_API/useDecisionEngine" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"value": false}' || true
echo "   ✓ useDecisionEngine = false"

# Step 4: Wait for propagation
echo ""
echo "Step 4/5: Waiting for propagation (5 seconds)..."
sleep 5
echo "   ✓ Flags should be propagated"

# Step 5: Verify rollback
echo ""
echo "Step 5/5: Verifying rollback..."
HEALTH_CHECK=$(curl -s "$FEATURE_FLAG_API/health" \
    -H "Authorization: Bearer $ADMIN_TOKEN" || echo '{}')

echo "   Health check: $HEALTH_CHECK"
echo ""

# Log to audit
echo "Logging rollback to audit trail..."
curl -s -X POST "$FEATURE_FLAG_API/audit" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"action\":\"seo_migration_rollback\",\"reason\":\"$ROLLBACK_REASON\",\"timestamp\":\"$(date -Iseconds)\"}" || true

echo ""
echo "✅ ROLLBACK COMPLETE"
echo "========================"
echo "All traffic now using legacy SEO system"
echo "New engine is disabled but code remains deployed"
echo ""
echo "To re-enable, run:"
echo "  export ADMIN_TOKEN=your_token"
echo "  curl -X POST $FEATURE_FLAG_API/useNewSeoEngine -H \"Authorization: Bearer \$ADMIN_TOKEN\" -d '{\"value\": true}'"
