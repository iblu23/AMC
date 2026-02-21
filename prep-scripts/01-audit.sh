#!/bin/bash
# =============================================================================
# Next.js Migration Prep — Audit Script
# Run: bash prep-scripts/01-audit.sh
# =============================================================================

set -e

REPORT_DIR="prep-reports"
mkdir -p "$REPORT_DIR"

echo "═══════════════════════════════════════════════════════════"
echo "  AMC-VISION — Next.js Migration Audit"
echo "═══════════════════════════════════════════════════════════"

# 1. TypeScript check
echo ""
echo "▶ [1/6] TypeScript strict check..."
npx tsc --noEmit --pretty 2>&1 | tee "$REPORT_DIR/typecheck-report.txt" || true
echo "  → Saved to $REPORT_DIR/typecheck-report.txt"

# 2. ESLint
echo ""
echo "▶ [2/6] ESLint audit..."
npx eslint . --ext .ts,.tsx,.js,.jsx --format json > "$REPORT_DIR/eslint-report.json" 2>/dev/null || true
ESLINT_ERRORS=$(cat "$REPORT_DIR/eslint-report.json" | node -e "
  const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
  const errors = data.reduce((sum,f) => sum + f.errorCount, 0);
  const warnings = data.reduce((sum,f) => sum + f.warningCount, 0);
  console.log(errors + ' errors, ' + warnings + ' warnings');
")
echo "  → ESLint: $ESLINT_ERRORS"
echo "  → Saved to $REPORT_DIR/eslint-report.json"

# 3. npm audit
echo ""
echo "▶ [3/6] npm security audit..."
npm audit --json > "$REPORT_DIR/npm-audit.json" 2>/dev/null || true
echo "  → Saved to $REPORT_DIR/npm-audit.json"

# 4. Vite-specific patterns scan
echo ""
echo "▶ [4/6] Scanning for Vite-specific patterns..."
echo "--- import.meta.env usages ---" > "$REPORT_DIR/vite-patterns.txt"
grep -rn "import\.meta\.env" src/ --include="*.ts" --include="*.tsx" >> "$REPORT_DIR/vite-patterns.txt" 2>/dev/null || true
echo "" >> "$REPORT_DIR/vite-patterns.txt"
echo "--- import.meta.hot usages ---" >> "$REPORT_DIR/vite-patterns.txt"
grep -rn "import\.meta\.hot" src/ --include="*.ts" --include="*.tsx" >> "$REPORT_DIR/vite-patterns.txt" 2>/dev/null || true
echo "" >> "$REPORT_DIR/vite-patterns.txt"
echo "--- import.meta.glob usages ---" >> "$REPORT_DIR/vite-patterns.txt"
grep -rn "import\.meta\.glob" src/ --include="*.ts" --include="*.tsx" >> "$REPORT_DIR/vite-patterns.txt" 2>/dev/null || true
VITE_COUNT=$(grep -c "import\.meta\.env" "$REPORT_DIR/vite-patterns.txt" 2>/dev/null || echo "0")
echo "  → Found $VITE_COUNT import.meta.env usages"
echo "  → Saved to $REPORT_DIR/vite-patterns.txt"

# 5. Browser API usage scan
echo ""
echo "▶ [5/6] Scanning for browser-only APIs in module scope..."
echo "--- window/document at module level (outside functions) ---" > "$REPORT_DIR/browser-apis.txt"
grep -rn "^const.*window\.\|^let.*window\.\|^var.*window\.\|^const.*document\.\|^let.*document\." src/ --include="*.ts" --include="*.tsx" >> "$REPORT_DIR/browser-apis.txt" 2>/dev/null || true
echo "" >> "$REPORT_DIR/browser-apis.txt"
echo "--- localStorage/sessionStorage at module level ---" >> "$REPORT_DIR/browser-apis.txt"
grep -rn "^.*localStorage\.\|^.*sessionStorage\." src/ --include="*.ts" --include="*.tsx" | grep -v "function\|=>\|if\s*(" >> "$REPORT_DIR/browser-apis.txt" 2>/dev/null || true
echo "  → Saved to $REPORT_DIR/browser-apis.txt"

# 6. react-router-dom usage scan
echo ""
echo "▶ [6/6] Scanning for react-router-dom imports..."
echo "--- react-router-dom imports ---" > "$REPORT_DIR/router-usage.txt"
grep -rn "from 'react-router-dom'\|from \"react-router-dom\"" src/ --include="*.ts" --include="*.tsx" >> "$REPORT_DIR/router-usage.txt" 2>/dev/null || true
ROUTER_COUNT=$(wc -l < "$REPORT_DIR/router-usage.txt" | tr -d ' ')
echo "  → Found $ROUTER_COUNT files importing react-router-dom"
echo "  → Saved to $REPORT_DIR/router-usage.txt"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  Audit complete. Reports saved to $REPORT_DIR/"
echo "═══════════════════════════════════════════════════════════"
ls -la "$REPORT_DIR/"
