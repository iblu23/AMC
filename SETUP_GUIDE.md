# Setup Guide

Complete guide for setting up the Art Medical Center website development environment.

## Prerequisites

### Required Software

1. **Node.js** (v18.0.0 or higher)
   ```bash
   # Check version
   node --version
   
   # Install via nvm (recommended)
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
   nvm install 18
   nvm use 18
   ```

2. **npm** (v9.0.0 or higher)
   ```bash
   # Check version
   npm --version
   
   # Update npm
   npm install -g npm@latest
   ```

3. **Git**
   ```bash
   # Check version
   git --version
   
   # Install on macOS
   brew install git
   
   # Install on Ubuntu/Debian
   sudo apt-get install git
   ```

### Optional Tools

- **VS Code** - Recommended IDE
- **Chrome DevTools** - For debugging
- **React DevTools** - Browser extension
- **Vercel CLI** - For deployment

## Initial Setup

### 1. Clone Repository

```bash
# Clone the repository
git clone https://github.com/yourusername/amc-website-vision.git

# Navigate to project directory
cd amc-website-vision
```

### 2. Install Dependencies

```bash
# Install all dependencies
npm install

# This will install:
# - React and React DOM
# - TypeScript
# - Vite
# - TailwindCSS
# - TanStack Query
# - Framer Motion
# - i18next
# - And all other dependencies
```

### 3. Environment Configuration

```bash
# Copy example environment file
cp .env.example .env

# Edit .env file with your values
nano .env  # or use your preferred editor
```

**Environment Variables**:

```env
# Sentry Error Tracking (Optional)
VITE_SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
VITE_SENTRY_ENVIRONMENT=development
VITE_ENABLE_ERROR_TRACKING=false

# App Version
VITE_APP_VERSION=1.0.0

# API Configuration (if needed)
VITE_API_URL=https://api.artmedicalcenter.eu
```

### 4. Verify Installation

```bash
# Start development server
npm run dev

# Should output:
# VITE v6.x.x  ready in xxx ms
# ➜  Local:   http://localhost:5173/
# ➜  Network: use --host to expose
```

Visit `http://localhost:5173` in your browser. You should see the homepage.

## Development Workflow

### Running the Development Server

```bash
# Start dev server with hot reload
npm run dev

# Start on specific port
npm run dev -- --port 3000

# Expose to network
npm run dev -- --host
```

### Code Quality Tools

#### ESLint

```bash
# Run linter
npm run lint

# Fix auto-fixable issues
npm run lint:fix
```

#### Prettier

```bash
# Check formatting
npm run format:check

# Format all files
npm run format
```

#### Pre-commit Hooks

Husky is configured to run linting and formatting before commits:

```bash
# Hooks run automatically on git commit
git add .
git commit -m "feat: add new feature"

# If hooks fail, fix issues and try again
```

### Testing

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test -- --watch

# Run tests with UI
npm run test:ui

# Generate coverage report
npm run test:coverage
```

### Building for Production

```bash
# Create production build
npm run build

# Output will be in dist/ folder

# Preview production build locally
npm run preview
```

## IDE Setup (VS Code)

### Recommended Extensions

Install these extensions for the best development experience:

1. **ESLint** (`dbaeumer.vscode-eslint`)
2. **Prettier** (`esbenp.prettier-vscode`)
3. **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
4. **TypeScript Vue Plugin (Volar)** (`Vue.vscode-typescript-vue-plugin`)
5. **Path Intellisense** (`christian-kohler.path-intellisense`)
6. **Auto Rename Tag** (`formulahendry.auto-rename-tag`)
7. **GitLens** (`eamodio.gitlens`)
8. **Error Lens** (`usernamehw.errorlens`)

### VS Code Settings

Create `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ]
}
```

## Common Tasks

### Adding a New Page

1. Create page component in `src/pages/`:
   ```typescript
   // src/pages/NewPage.tsx
   import { SEO } from '@/components/SEO';
   
   export default function NewPage() {
     return (
       <>
         <SEO
           title="New Page"
           description="Description of new page"
         />
         <div>
           <h1>New Page</h1>
         </div>
       </>
     );
   }
   ```

2. Add route in `src/App.tsx`:
   ```typescript
   const NewPage = lazy(() => import('./pages/NewPage'));
   
   // In Routes:
   <Route path="/new-page" element={<NewPage />} />
   ```

3. Add navigation link in `src/components/LandingHeader.tsx`

### Adding a New Component

1. Create component file:
   ```bash
   # Create component
   touch src/components/MyComponent.tsx
   
   # Create test file
   touch src/components/__tests__/MyComponent.test.tsx
   ```

2. Implement component with TypeScript:
   ```typescript
   import { memo } from 'react';
   
   interface MyComponentProps {
     title: string;
     onAction?: () => void;
   }
   
   export const MyComponent = memo(({ title, onAction }: MyComponentProps) => {
     return (
       <div>
         <h2>{title}</h2>
         <button onClick={onAction}>Action</button>
       </div>
     );
   });
   
   MyComponent.displayName = 'MyComponent';
   ```

3. Write tests:
   ```typescript
   import { render, screen } from '@testing-library/react';
   import { MyComponent } from '../MyComponent';
   
   describe('MyComponent', () => {
     it('renders title', () => {
       render(<MyComponent title="Test" />);
       expect(screen.getByText('Test')).toBeInTheDocument();
     });
   });
   ```

### Adding Translations

1. Add translations to `src/i18n/locales/`:
   ```json
   // en/translation.json
   {
     "newFeature": {
       "title": "New Feature",
       "description": "Feature description"
     }
   }
   ```

2. Use in components:
   ```typescript
   import { useTranslation } from 'react-i18next';
   
   const { t } = useTranslation();
   
   <h1>{t('newFeature.title')}</h1>
   ```

### Optimizing Images

```bash
# Optimize images in Gallery folder
npm run optimize-images

# This will:
# - Convert to WebP
# - Compress images
# - Generate responsive sizes
```

## Troubleshooting

### Common Issues

#### 1. Port Already in Use

```bash
# Error: Port 5173 is already in use
# Solution: Use different port
npm run dev -- --port 3000
```

#### 2. Module Not Found

```bash
# Error: Cannot find module 'xyz'
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

#### 3. TypeScript Errors

```bash
# Error: Type errors in IDE
# Solution: Restart TypeScript server in VS Code
# Cmd/Ctrl + Shift + P -> "TypeScript: Restart TS Server"
```

#### 4. Build Fails

```bash
# Error: Build fails with memory error
# Solution: Increase Node memory
NODE_OPTIONS=--max-old-space-size=4096 npm run build
```

#### 5. Husky Hooks Not Working

```bash
# Error: Pre-commit hooks not running
# Solution: Reinstall husky
npm run prepare
```

### Getting Help

1. Check existing documentation
2. Search GitHub issues
3. Check console for error messages
4. Enable verbose logging:
   ```bash
   DEBUG=* npm run dev
   ```

## Performance Optimization

### Development

```bash
# Use faster builds in development
npm run dev -- --force

# Disable source maps for faster builds
VITE_DISABLE_SOURCEMAPS=true npm run dev
```

### Production

```bash
# Analyze bundle size
npm run build -- --mode analyze

# Check for unused dependencies
npx depcheck

# Update dependencies
npm update
```

## Security Best Practices

### Before Committing

1. Never commit `.env` files
2. Check for sensitive data in code
3. Run security audit:
   ```bash
   npm audit
   npm audit fix
   ```

### Regular Maintenance

```bash
# Update dependencies weekly
npm update

# Check for security vulnerabilities
npm audit

# Update to latest major versions (carefully)
npx npm-check-updates -u
npm install
```

## Deployment

### Vercel Deployment

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Login to Vercel:
   ```bash
   vercel login
   ```

3. Deploy:
   ```bash
   # Preview deployment
   vercel
   
   # Production deployment
   vercel --prod
   ```

### Manual Deployment

1. Build the project:
   ```bash
   npm run build
   ```

2. Upload `dist/` folder to your hosting provider

3. Configure server for SPA routing

## Next Steps

After setup is complete:

1. ✅ Read `README.md` for project overview
2. ✅ Read `ARCHITECTURE.md` for technical details
3. ✅ Explore the codebase
4. ✅ Run tests to ensure everything works
5. ✅ Make your first commit
6. ✅ Deploy to preview environment

## Additional Resources

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)
- [TailwindCSS Docs](https://tailwindcss.com/docs)
- [TanStack Query Docs](https://tanstack.com/query/latest)

---

**Need help?** Contact the development team or check the documentation.
