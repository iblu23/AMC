# Dependencies Installation Guide

## Required Dependencies

Run these commands to install all required dependencies for the optimizations:

### 1. Testing Framework
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitest/ui @vitest/coverage-v8 @types/node
```

### 2. Error Tracking
```bash
npm install @sentry/react
```

### 3. Image Optimization (Optional)
```bash
npm install -D sharp
```

## All-in-One Command

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitest/ui @vitest/coverage-v8 @types/node sharp && npm install @sentry/react
```

## Verify Installation

```bash
# Run tests
npm test

# Check if Sentry is available
npm list @sentry/react

# Check if image optimization works
npm run optimize-images
```

## TypeScript Errors

After installation, TypeScript errors in the following files will be resolved:
- `vitest.config.ts`
- `src/test/setup.ts`
- `src/components/__tests__/*.test.tsx`
- `src/lib/sentry.ts`
- `src/components/ErrorBoundary.tsx`
- `src/main.tsx`

## Next Steps

After installing dependencies:
1. Copy `.env.example` to `.env`
2. Configure environment variables
3. Run tests: `npm test`
4. Update SEO schema with real data
5. Create backend API endpoint
