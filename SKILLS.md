# AMC-VISION Agent Skills Matrix

## 🎨 Theme System Skills

### OKLCH Color Space Mastery
- **Perceptual Color Theory**: Understand OKLab color space for uniform color perception
- **Color Conversion**: HSL ↔ OKLCH ↔ RGB conversions with proper math
- **Contrast Calculation**: WCAG AA compliance using OKLCH lightness differences
- **Color Harmony**: Create balanced palettes using OKLCH hue/chroma relationships
- **Gradient Generation**: Multi-stop gradients with smooth OKLCH transitions

### Design Token Architecture
- **Token Derivation**: Primary → glow, border, focus, background auto-derivation
- **Global Token Mapping**: Unified token system across all UI components
- **Semantic Naming**: Clinical, holistic, premium, boutique tone presets
- **Token Validation**: Ensure token consistency and prevent circular dependencies
- **Export Systems**: Generate Tailwind config, CSS variables, JSON manifests

### Precision Control Implementation
- **Fine-tuning Logic**: Shift-key 0.1x increment controls for numeric inputs
- **Drag Interactions**: Mouse/touch draggable scrubbers with haptic feedback
- **Real-time Updates**: Debounced preview updates during value changes
- **Range Validation**: Clamp values to acceptable ranges with visual feedback
- **Undo/Redo**: State history management for precision edits

### Draft/Commit State Management
- **State Separation**: Draft vs committed theme isolation
- **Live Preview**: Real-time iframe updates without affecting main site
- **Dirty Tracking**: JSON comparison for change detection
- **Rollback Safety**: Discard changes with guaranteed state restoration
- **Atomic Commits**: All-or-nothing theme application

### Hierarchical Navigation
- **Site Map Architecture**: Page → Section → Object hierarchy definition
- **BroadcastChannel Sync**: Cross-iframe communication for selection
- **Visual Highlighting**: Orchestrator-controlled element highlighting
- **Context Awareness**: Section-specific token overrides
- **Navigation State**: Selected page/section/object management

## 🏗️ Frontend Architecture Skills

### React Ecosystem Mastery
- **Component Patterns**: Compound components, render props, custom hooks
- **State Management**: Zustand stores, Context providers, local state
- **Performance Optimization**: React.memo, useMemo, useCallback profiling
- **Error Boundaries**: Class and function component error handling
- **Concurrent Features**: Suspense, lazy loading, transitions

### TypeScript Expertise
- **Type System**: Advanced types, generics, conditional types
- **Interface Design**: API contracts, component props, state shapes
- **Type Safety**: No `any` usage, proper type guards, discriminated unions
- **Module System**: Barrel exports, tree-shaking, type-only imports
- **Declaration Files**: .d.ts files for untyped dependencies

### CSS & Styling Architecture
- **Tailwind CSS**: Utility-first design with custom configurations
- **CSS-in-JS**: Styled components, emotion, CSS variables
- **Responsive Design**: Mobile-first breakpoints, container queries
- **Animation Systems**: Framer Motion, GSAP, CSS transitions
- **Theme Integration**: Dynamic CSS variable injection

### Performance Engineering
- **Bundle Optimization**: Code splitting, tree shaking, dynamic imports
- **Loading Strategies**: Lazy loading, prefetching, priority hints
- **Memory Management**: Cleanup functions, event listener removal
- **Rendering Optimization**: Virtual scrolling, memoization strategies
- **Network Performance**: Request optimization, caching strategies

### Accessibility Implementation
- **WCAG 2.1 AA**: Contrast, keyboard navigation, screen reader support
- **ARIA Patterns**: Live regions, landmarks, descriptions
- **Focus Management**: Trap, restore, skip links
- **Semantic HTML**: Proper element usage, heading hierarchy
- **Testing Accessibility**: Automated tools, manual testing

## 🔧 Backend Development Skills

### Express.js Architecture
- **Route Design**: RESTful patterns, parameter validation, error handling
- **Middleware Chain**: Authentication, CORS, logging, rate limiting
- **Error Handling**: Centralized error management, proper HTTP status codes
- **Security**: Helmet, input validation, SQL injection prevention
- **Performance**: Compression, caching, connection pooling

### PostgreSQL Database Design
- **Schema Design**: Normalization, indexing, constraints
- **Migration Management**: Version-controlled schema changes
- **Query Optimization**: EXPLAIN analysis, query planning
- **Data Seeding**: Initial data population, test data generation
- **Connection Management**: Pool configuration, transaction handling

### Authentication & Security
- **JWT Implementation**: Token generation, validation, refresh
- **Password Security**: bcrypt hashing, salt management
- **Session Management**: Secure cookie configuration
- **Authorization**: Role-based access control
- **Security Headers**: CSP, HSTS, XSS protection

### File Storage Systems
- **Local Storage**: File system management, path validation
- **Cloud Storage**: Vercel Blob integration, URL generation
- **Upload Handling**: Multer configuration, file validation
- **Migration Scripts**: Storage system transitions
- **Media Processing**: Sharp optimization, format conversion

### API Development
- **REST Principles**: Proper HTTP methods, status codes, responses
- **Validation**: Input sanitization, schema validation
- **Documentation**: API specs, endpoint documentation
- **Testing**: Unit tests, integration tests, API testing
- **Monitoring**: Request logging, performance metrics

## 🚀 DevOps & Deployment Skills

### Vercel Platform
- **Configuration**: vercel.json setup, build optimization
- **Environment Variables**: Secure configuration management
- **Deployment Pipeline**: Preview deployments, production promotion
- **Analytics Integration**: Speed insights, user analytics
- **Edge Functions**: Serverless API optimization

### Database Operations
- **Neon PostgreSQL**: Serverless database management
- **Connection Strings**: Secure URL configuration
- **Backup Strategies**: Data protection, recovery plans
- **Performance Tuning**: Index optimization, query analysis
- **Monitoring**: Database metrics, alerting

### Performance Monitoring
- **Web Vitals**: FCP, LCP, CLS, FID, INP, TTFB tracking
- **Error Tracking**: Sentry integration, error categorization
- **User Analytics**: Behavior tracking, conversion metrics
- **Performance Budgets**: Bundle size limits, load time targets
- **A/B Testing**: Feature rollout, performance comparison

### Testing Strategies
- **Unit Testing**: Vitest configuration, test organization
- **Integration Testing**: API testing, database testing
- **E2E Testing**: Playwright automation, cross-browser testing
- **Performance Testing**: Lighthouse CI, load testing
- **Accessibility Testing**: Automated checks, manual verification

## 🎯 Specialized Domain Skills

### Medical Aesthetics Industry
- **Luxury Branding**: Premium visual design principles
- **Medical Compliance**: Healthcare industry standards
- **Patient Experience**: User journey optimization
- **Service Presentation**: Treatment showcase techniques
- **Trust Signals**: Professional credibility elements

### Content Management
- **Dynamic Content**: Admin-manageable sections
- **Media Libraries**: Image organization, optimization
- **SEO Optimization**: Meta tags, structured data, sitemaps
- **Multi-language**: i18next implementation, content translation
- **Content Scheduling**: Publication timing, content lifecycle

### User Experience Design
- **Interaction Patterns**: Micro-interactions, feedback systems
- **Visual Hierarchy**: Information architecture, visual flow
- **Mobile Experience**: Touch interactions, responsive design
- **Loading States**: Skeleton screens, progress indicators
- **Error States**: Graceful failure handling, recovery options

## 🔍 Debugging & Problem Solving

### Frontend Debugging
- **Browser DevTools**: Performance profiling, memory analysis
- **React DevTools**: Component inspection, state debugging
- **Network Analysis**: Request optimization, caching issues
- **Console Debugging**: Effective logging, error tracing
- **Cross-browser Testing**: Compatibility issue resolution

### Backend Debugging
- **Log Analysis**: Structured logging, error correlation
- **Database Debugging**: Query analysis, performance issues
- **API Testing**: Postman/curl testing, endpoint validation
- **Environment Issues**: Configuration problems, deployment issues
- **Performance Profiling**: Request timing, bottleneck identification

### System Integration
- **Cross-iframe Communication**: PostMessage, BroadcastChannel
- **State Synchronization**: Frontend/backend consistency
- **Cache Invalidation**: Multi-layer cache management
- **Error Propagation**: Error boundary cascades
- **Feature Flags**: Conditional feature rollout

## 📚 Continuous Learning Skills

### Technology Tracking
- **Framework Updates**: React, Node.js, TypeScript evolution
- **Tool Improvements**: Vite, Vitest, Playwright enhancements
- **Industry Trends**: Performance optimization, accessibility standards
- **Security Updates**: Vulnerability monitoring, patch management
- **Best Practices**: Code quality, architecture patterns

### Documentation Skills
- **Code Documentation**: JSDoc, README files, inline comments
- **Architecture Documentation**: System design, decision records
- **API Documentation**: Endpoint specifications, usage examples
- **Process Documentation**: Development workflows, deployment guides
- **Knowledge Sharing**: Team communication, best practice dissemination

---

**Skill Level**: Expert  
**Specialization**: Luxury Theme Systems & Performance Architecture  
**Last Updated**: February 2026
