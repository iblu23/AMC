import { NextRequest, NextResponse } from 'next/server';

/**
 * Performance Metrics Collection API
 * Receives and processes Web Vitals and performance data from the client
 */

interface PerformanceMetric {
  metric: string;
  value: number;
  id: string;
  rating?: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userAgent: string;
  connection?: string;
}

interface PerformanceStats {
  totalSamples: number;
  averageValue: number;
  goodCount: number;
  needsImprovementCount: number;
  poorCount: number;
  p75: number;
  p95: number;
}

// In-memory storage (replace with database in production)
const metricsStore = new Map<string, PerformanceMetric[]>();

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    let metric: PerformanceMetric;
    try {
      metric = JSON.parse(rawBody) as PerformanceMetric;
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }
    
    // Validate metric data
    if (!metric.metric || typeof metric.value !== 'number' || !metric.timestamp) {
      return NextResponse.json(
        { error: 'Invalid metric data' },
        { status: 400 }
      );
    }

    // Store metric (in production, use a proper database)
    const key = `${metric.metric}_${new Date().toISOString().split('T')[0]}`;
    const existingMetrics = metricsStore.get(key) || [];
    existingMetrics.push(metric);
    metricsStore.set(key, existingMetrics);

    // Log in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Performance Metric Received:`, {
        metric: metric.metric,
        value: `${metric.value.toFixed(2)}${metric.metric === 'CLS' ? '' : 'ms'}`,
        rating: metric.rating,
        url: metric.url
      });
    }

    // Send to external analytics if configured
    if (process.env.ANALYTICS_WEBHOOK_URL) {
      try {
        await fetch(process.env.ANALYTICS_WEBHOOK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.ANALYTICS_API_KEY}`
          },
          body: JSON.stringify(metric)
        });
      } catch (error) {
        console.error('Failed to send metric to external analytics:', error);
      }
    }

    return NextResponse.json({ success: true, received: metric.metric });

  } catch (error) {
    console.error('Error processing performance metric:', error);
    return NextResponse.json(
      { error: 'Failed to process metric' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const metric = url.searchParams.get('metric');
    const days = parseInt(url.searchParams.get('days') || '7');

    if (!metric) {
      // Return overview of all metrics
      const overview: Record<string, PerformanceStats> = {};
      
      for (const [key, metrics] of metricsStore.entries()) {
        const metricName = key.split('_')[0];
        if (!overview[metricName]) {
          const allMetrics = Array.from(metricsStore.values())
            .flat()
            .filter(m => m.metric === metricName)
            .filter(m => Date.now() - m.timestamp < days * 24 * 60 * 60 * 1000);

          if (allMetrics.length > 0) {
            const values = allMetrics.map(m => m.value).sort((a, b) => a - b);
            const goodCount = allMetrics.filter(m => m.rating === 'good').length;
            const needsImprovementCount = allMetrics.filter(m => m.rating === 'needs-improvement').length;
            const poorCount = allMetrics.filter(m => m.rating === 'poor').length;

            overview[metricName] = {
              totalSamples: allMetrics.length,
              averageValue: values.reduce((a, b) => a + b, 0) / values.length,
              goodCount,
              needsImprovementCount,
              poorCount,
              p75: values[Math.floor(values.length * 0.75)] || 0,
              p95: values[Math.floor(values.length * 0.95)] || 0
            };
          }
        }
      }

      return NextResponse.json({ overview, period: `${days} days` });
    }

    // Return specific metric data
    const metricData = Array.from(metricsStore.values())
      .flat()
      .filter(m => m.metric === metric)
      .filter(m => Date.now() - m.timestamp < days * 24 * 60 * 60 * 1000)
      .sort((a, b) => b.timestamp - a.timestamp);

    return NextResponse.json({
      metric,
      data: metricData,
      count: metricData.length,
      period: `${days} days`
    });

  } catch (error) {
    console.error('Error retrieving performance metrics:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve metrics' },
      { status: 500 }
    );
  }
}

// Configure route segment config for Edge Runtime
export const runtime = 'edge';
export const dynamic = 'force-dynamic';