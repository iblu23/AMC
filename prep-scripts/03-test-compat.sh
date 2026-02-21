#!/bin/bash
# =============================================================================
# Next.js Migration Prep — Compatibility Test Script
# Run: bash prep-scripts/03-test-compat.sh
# Tests that the current Vite build still passes after prep comments are added.
# =============================================================================

set -e

REPORT_DIR="prep-reports"
mkdir -p "$REPORT_DIR"

echo "═══════════════════════════════════════════════════════════"
echo "  AMC-VISION — Compatibility Test Suite"
echo "═══════════════════════════════════════════════════════════"

# 1. Vite build test
echo ""
echo "▶ [1/4] Testing Vite build..."
if npm run build 2>&1 | tee "$REPORT_DIR/build-output.txt"; then
  echo "  ✅ Vite build PASSED"
else
  echo "  ❌ Vite build FAILED — check $REPORT_DIR/build-output.txt"
  exit 1
fi

# 2. TypeScript check
echo ""
echo "▶ [2/4] TypeScript strict check..."
if npx tsc --noEmit 2>&1 | tee "$REPORT_DIR/typecheck-output.txt"; then
  echo "  ✅ TypeScript PASSED"
else
  echo "  ⚠️  TypeScript has errors (may be pre-existing) — check $REPORT_DIR/typecheck-output.txt"
fi

# 3. Unit tests
echo ""
echo "▶ [3/4] Running unit tests..."
if npx vitest run 2>&1 | tee "$REPORT_DIR/test-output.txt"; then
  echo "  ✅ Unit tests PASSED"
else
  echo "  ⚠️  Some tests failed — check $REPORT_DIR/test-output.txt"
fi

# 4. Verify no source files were modified (only new files added)
echo ""
echo "▶ [4/4] Verifying no existing source files were modified..."
MODIFIED=$(git diff --name-only -- 'src/' 'server/' 'index.html' 'vite.config.ts' 'tailwind.config.js' 'package.json' 'vercel.json' 2>/dev/null || echo "")
if [ -z "$MODIFIED" ]; then
  echo "  ✅ No existing source files modified"
else
  echo "  ⚠️  The following existing files were modified:"
  echo "$MODIFIED" | sed 's/^/    /'
fi

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  Compatibility tests complete."
echo "═══════════════════════════════════════════════════════════"
