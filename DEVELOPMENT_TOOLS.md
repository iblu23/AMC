# Development Tools & Error Identification

This document outlines the enhanced development tools and error identification features available in the AMC-VISION project.

## 🛠️ Enhanced React Developer Tools

### React DevTools Integration
- **Automatic Connection**: React DevTools automatically connect in development mode
- **Component Inspection**: Enhanced component tree inspection with proper naming
- **State Debugging**: Real-time state and props inspection

### Error Boundary System
- **Global Error Catching**: Comprehensive error boundary wrapping the entire app
- **Detailed Error Reports**: Stack traces, component stacks, and error context
- **Error Recovery**: Automatic retry mechanisms and manual reset options
- **Error Reporting**: Copy-to-clipboard error reports for easy bug reporting

## 🔍 Development Utilities

### DevTools Manager (`src/utils/devTools.ts`)
Enhanced development utilities that provide:

#### Features
- **Error Overlay**: Real-time error display with detailed information
- **Performance Monitoring**: Component render performance tracking
- **Keyboard Shortcuts**: Quick access to development tools
- **Component Highlighting**: Visual component identification (optional)
- **Error Logging**: Persistent error storage in session storage

#### Keyboard Shortcuts
- `Ctrl+Shift+D`: Toggle development tools panel
- `Ctrl+Shift+E`: Show error log
- `Ctrl+Shift+P`: Show performance metrics

#### Configuration Options
```typescript
interface DevToolsConfig {
    enableReactDevTools: boolean;
    enableComponentHighlighting: boolean;
    enablePerformanceMonitoring: boolean;
    enableErrorOverlay: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
}
```

## 🚀 Development Scripts

### Enhanced Development Commands
```bash
# Standard development
npm run dev

# Enhanced debugging mode
npm run dev:debug

# Build with bundle analysis
npm run build:analyze

# Type checking
npm run typecheck

# Linting
npm run lint

# Testing
npm run test
npm run test:watch
npm run test:coverage
```

## 📊 Performance Monitoring

### Metrics Tracked
- **First Contentful Paint (FCP)**: Time to first content render
- **Time to Interactive (TTI)**: When the page becomes fully interactive
- **DOM Ready**: DOMContentLoaded event timing
- **Load Time**: Complete page load timing
- **Component Render Time**: Individual component performance

### Performance Warnings
- Components taking longer than 16ms (one frame) are flagged
- Slow render notifications in console
- Performance metrics available in dev tools panel

## 🐛 Error Identification

### Error Types Captured
1. **JavaScript Runtime Errors**: Unhandled exceptions
2. **Promise Rejections**: Unhandled promise rejections
3. **Console Errors**: Intercepted console.error calls
4. **React Errors**: Component render errors via ErrorBoundary

### Error Reporting Features
- **Unique Error IDs**: Timestamped error identifiers
- **Context Information**: URL, user agent, viewport data
- **Stack Traces**: Complete error stack traces
- **Component Stacks**: React component hierarchy
- **Copy Reports**: One-click error report copying

### Error Recovery
- **Automatic Retry**: Attempt to recover from errors
- **Manual Reset**: User-initiated error boundary reset
- **Page Reload**: Full page refresh option
- **Navigation**: Navigate to home page option

## 🎯 Development Best Practices

### Error Boundary Usage
```typescript
// Wrap individual components
<ErrorBoundary fallback={<CustomError />}>
    <RiskyComponent />
</ErrorBoundary>

// HOC for easier usage
const SafeComponent = withErrorBoundary(RiskyComponent, {
    fallback: <CustomError />,
    resetKeys: ['someProp']
});
```

### Performance Monitoring
```typescript
// Performance marks
performance.mark('component-render-start');
// ... component logic
performance.mark('component-render-end');
performance.measure('component-render', 'component-render-start', 'component-render-end');
```

### Error Handling
```typescript
// Manual error reporting
const handleError = useErrorHandler();
handleError(new Error('Something went wrong'), 'Additional context');
```

## 🔧 Configuration

### Environment Variables
```bash
# Enable/disable features
VITE_DEBUG=true
VITE_ENABLE_ERROR_TRACKING=true
```

### Vite Configuration
- **Source Maps**: Inline source maps in development
- **Error Overlay**: Enhanced Vite error overlay
- **Hot Module Replacement**: Fast development iteration

## 📱 Browser Compatibility

### Development Tools Support
- **Chrome**: Full support with React DevTools
- **Firefox**: Full support with React DevTools
- **Safari**: Limited support (no React DevTools)
- **Edge**: Full support with React DevTools

### Performance Monitoring
- **Navigation Timing API**: Supported in all modern browsers
- **Performance Observer**: Supported in Chrome, Firefox, Edge
- **Paint Timing API**: Supported in Chrome, Firefox, Edge

## 🚨 Troubleshooting

### Common Issues

#### React DevTools Not Connecting
1. Ensure running in development mode
2. Check browser console for connection errors
3. Try refreshing the page

#### Performance Monitoring Not Working
1. Check browser support for Performance APIs
2. Ensure `enablePerformanceMonitoring` is true
3. Look for console warnings about API availability

#### Error Boundary Not Catching Errors
1. Verify ErrorBoundary is properly wrapped
2. Check for errors outside React tree
3. Ensure error reporting is configured

### Debug Mode
Enable enhanced debugging with:
```bash
npm run dev:debug
```

This enables:
- Verbose logging
- Extended error details
- Performance profiling
- Component highlighting

## 📚 Additional Resources

- [React DevTools Documentation](https://reactjs.org/blog/2019/08/15/new-react-devtools.html)
- [Error Boundaries Documentation](https://reactjs.org/docs/error-boundaries.html)
- [Performance API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Performance)
- [Vite Development Guide](https://vitejs.dev/guide/)
