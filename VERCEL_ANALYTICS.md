# Vercel Analytics Integration

## Overview
AMC website is now integrated with Vercel Analytics and Speed Insights for comprehensive performance and usage monitoring.

## Implementation Details

### Components Added
- `@vercel/analytics/react` - Page views, custom events, and user analytics
- `@vercel/speed-insights/react` - Core Web Vitals and performance monitoring

### Integration Location
Both components are added to `src/App.tsx` at the root level:
```tsx
<Analytics />
<SpeedInsights />
```

## Features

### Vercel Analytics
- **Page Views**: Automatic tracking of all page navigation
- **Custom Events**: Can be added for specific user interactions
- **User Analytics**: Anonymous visitor insights and behavior patterns
- **Conversion Tracking**: Goal and funnel analysis capabilities

### Speed Insights
- **Core Web Vitals**: LCP, FID, CLS monitoring
- **Performance Metrics**: Page load times and resource loading
- **Geographic Data**: Performance by region and device
- **Real User Monitoring**: Actual user experience data

## Configuration

### Environment Variables
No additional configuration required. The analytics automatically work in production on Vercel deployments.

### Local Development
- Analytics data is stored locally during development
- No data is sent to Vercel when running locally
- Full functionality available for testing

## Accessing Analytics

1. **Vercel Dashboard**: Navigate to your project dashboard
2. **Analytics Tab**: View real-time and historical data
3. **Speed Insights**: Monitor performance metrics
4. **Custom Events**: Track specific user interactions

## Privacy & Compliance

- **GDPR Compliant**: No personal data collected
- **Cookie-less**: Uses privacy-first tracking approach
- **Anonymous**: All data is aggregated and anonymized
- **Opt-out Available**: Users can disable tracking via browser settings

## Custom Events (Optional)

To track specific user interactions, you can add custom events:

```tsx
import { Analytics } from '@vercel/analytics/react';

// Example: Track button clicks
<Analytics 
  beforeSend={(event) => {
    // Modify or filter events before sending
    return event;
  }}
/>
```

## Performance Impact

- **Minimal Overhead**: < 1KB bundle size impact
- **Async Loading**: Non-blocking implementation
- **Zero Configuration**: Works out of the box
- **CDN Optimized**: Served from Vercel's global CDN

## Data Retention

- **Analytics Data**: Retained for 13 months
- **Speed Insights**: Retained for 13 months  
- **Export Available**: Data can be exported for analysis
- **API Access**: Available for custom integrations

## Deployment

Analytics are automatically enabled when deployed to Vercel. No additional steps required:

1. Deploy to Vercel (already configured)
2. Analytics start collecting data immediately
3. View data in Vercel dashboard

## Monitoring

Key metrics to monitor:
- **Page Views**: Track traffic patterns
- **Bounce Rate**: User engagement metrics
- **Core Web Vitals**: Performance scores
- **Geographic Distribution**: User locations
- **Device Types**: Mobile vs desktop usage

## Support

For detailed analytics setup and advanced features:
- [Vercel Analytics Documentation](https://vercel.com/docs/analytics)
- [Speed Insights Documentation](https://vercel.com/docs/speed-insights)
- [Custom Events Guide](https://vercel.com/docs/analytics/custom-events)
