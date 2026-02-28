/**
 * Data Quality Analysis Script for Analytics Dashboard
 *
 * This script analyzes data quality across all tracked fields in the analytics dashboard.
 * Run with: npx tsx src/scripts/analyze-dashboard-data-quality.ts
 */

import 'dotenv/config';
import { pool } from '../db/drizzle';

interface DataQualityResult {
    table: string;
    field: string;
    totalRows: number;
    nullCount: number;
    emptyCount: number;
    uniqueCount: number;
    completeness: number;
    issues: string[];
}

interface AnomalyResult {
    table: string;
    field: string;
    anomalyType: string;
    count: number;
    sampleValues: string[];
}

async function analyzeFieldQuality(
    tableName: string,
    fieldName: string
): Promise<DataQualityResult> {
    const result = await pool.query(`
    SELECT 
      COUNT(*) as total_rows,
      COUNT(*) - COUNT(${fieldName}) as null_count,
      COUNT(CASE WHEN ${fieldName} IS NOT NULL AND ${fieldName}::text = '' THEN 1 END) as empty_count,
      COUNT(DISTINCT ${fieldName}) as unique_count
    FROM ${tableName}
  `);

    const row = result.rows[0];
    const totalRows = parseInt(row.total_rows) || 0;
    const nullCount = parseInt(row.null_count) || 0;
    const emptyCount = parseInt(row.empty_count) || 0;
    const uniqueCount = parseInt(row.unique_count) || 0;

    const completeness =
        totalRows > 0 ? ((totalRows - nullCount - emptyCount) / totalRows) * 100 : 0;

    const issues: string[] = [];
    if (completeness < 50) issues.push('LOW_COMPLETENESS');
    if (uniqueCount === 1 && totalRows > 1) issues.push('SINGLE_VALUE');
    if (emptyCount > 0) issues.push('EMPTY_STRINGS');

    return {
        table: tableName,
        field: fieldName,
        totalRows,
        nullCount,
        emptyCount,
        uniqueCount,
        completeness: Math.round(completeness * 100) / 100,
        issues,
    };
}

async function analyzeDateConsistency(tableName: string): Promise<AnomalyResult[]> {
    const anomalies: AnomalyResult[] = [];

    // Check for future dates
    const futureResult = await pool.query(`
    SELECT COUNT(*) as count
    FROM ${tableName}
    WHERE event_date::date > CURRENT_DATE
  `);

    if (parseInt(futureResult.rows[0]?.count || '0') > 0) {
        const samples = await pool.query(`
      SELECT event_date 
      FROM ${tableName}
      WHERE event_date::date > CURRENT_DATE
      LIMIT 5
    `);
        anomalies.push({
            table: tableName,
            field: 'event_date',
            anomalyType: 'FUTURE_DATE',
            count: parseInt(futureResult.rows[0].count),
            sampleValues: samples.rows.map((r) => r.event_date),
        });
    }

    // Check for very old dates (before 2020)
    const oldResult = await pool.query(`
    SELECT COUNT(*) as count
    FROM ${tableName}
    WHERE event_date::date < '2020-01-01'
  `);

    if (parseInt(oldResult.rows[0]?.count || '0') > 0) {
        anomalies.push({
            table: tableName,
            field: 'event_date',
            anomalyType: 'OLD_DATE',
            count: parseInt(oldResult.rows[0].count),
            sampleValues: [],
        });
    }

    return anomalies;
}

async function checkDuplicateRecords(tableName: string): Promise<AnomalyResult[]> {
    const anomalies: AnomalyResult[] = [];

    // Check for potential duplicate sessions
    const duplicateResult = await pool.query(`
    SELECT visitor_id, session_id, COUNT(*) as count
    FROM ${tableName}
    GROUP BY visitor_id, session_id
    HAVING COUNT(*) > 100
    ORDER BY count DESC
    LIMIT 10
  `);

    if (duplicateResult.rows.length > 0) {
        anomalies.push({
            table: tableName,
            field: 'session_id',
            anomalyType: 'EXCESSIVE_EVENTS_PER_SESSION',
            count: duplicateResult.rows.length,
            sampleValues: duplicateResult.rows.map((r) => `${r.visitor_id}: ${r.count} events`),
        });
    }

    return anomalies;
}

async function analyzeBookingDataQuality(): Promise<DataQualityResult[]> {
    const results: DataQualityResult[] = [];

    const fields = [
        'booking_reference',
        'customer_name',
        'customer_email',
        'customer_phone',
        'booking_date',
        'booking_time',
        'status',
        'payment_status',
        'amount',
        'service_id',
        'staff_id',
    ];

    for (const field of fields) {
        const result = await analyzeFieldQuality('bookings', field);
        results.push(result);
    }

    return results;
}

async function analyzeSiteVisitEventsDataQuality(): Promise<DataQualityResult[]> {
    const results: DataQualityResult[] = [];

    // Key fields for analytics
    const fields = [
        { name: 'event_date', numeric: false },
        { name: 'path', numeric: false },
        { name: 'visitor_id', numeric: false },
        { name: 'session_id', numeric: false },
        { name: 'full_path', numeric: false },
        { name: 'referrer', numeric: false },
        { name: 'referrer_domain', numeric: false },
        { name: 'traffic_source', numeric: false },
        { name: 'utm_source', numeric: false },
        { name: 'utm_medium', numeric: false },
        { name: 'utm_campaign', numeric: false },
        { name: 'browser', numeric: false },
        { name: 'operating_system', numeric: false },
        { name: 'device_type', numeric: false },
        { name: 'screen_resolution', numeric: false },
        { name: 'language', numeric: false },
        { name: 'timezone', numeric: false },
        { name: 'country', numeric: false },
        { name: 'city', numeric: false },
        { name: 'landing_path', numeric: false },
        { name: 'is_conversion', numeric: true },
    ];

    for (const field of fields) {
        const result = await analyzeFieldQuality('site_visit_events', field.name);
        results.push(result);
    }

    return results;
}

async function analyzePatientsDataQuality(): Promise<DataQualityResult[]> {
    const results: DataQualityResult[] = [];

    const fields = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'date_of_birth',
        'pesel',
        'address',
        'is_active',
    ];

    for (const field of fields) {
        const result = await analyzeFieldQuality('patients', field);
        results.push(result);
    }

    return results;
}

async function main() {
    console.log('=== ANALYTICS DASHBOARD DATA QUALITY ANALYSIS ===\n');

    try {
        // Check if tables exist
        const tableCheck = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('site_visit_events', 'bookings', 'patients', 'site_visits')
    `);

        const existingTables = tableCheck.rows.map((r) => r.table_name);
        console.log('Existing tables:', existingTables.join(', '), '\n');

        if (!existingTables.includes('site_visit_events')) {
            console.log(
                'site_visit_events table does not exist yet. Run the analytics tracking first.'
            );
            process.exit(0);
        }

        // Analyze site_visit_events
        console.log('=== SITE_VISIT_EVENTS QUALITY ANALYSIS ===\n');
        const siteVisitResults = await analyzeSiteVisitEventsDataQuality();

        for (const result of siteVisitResults) {
            console.log(`Field: ${result.field}`);
            console.log(`  Total: ${result.totalRows}, Completeness: ${result.completeness}%`);
            console.log(
                `  Null: ${result.nullCount}, Empty: ${result.emptyCount}, Unique: ${result.uniqueCount}`
            );
            if (result.issues.length > 0) {
                console.log(`  Issues: ${result.issues.join(', ')}`);
            }
            console.log();
        }

        // Analyze date consistency
        console.log('=== DATE CONSISTENCY ANALYSIS ===\n');
        const dateAnomalies = await analyzeDateConsistency('site_visit_events');
        for (const anomaly of dateAnomalies) {
            console.log(`Table: ${anomaly.table}, Field: ${anomaly.field}`);
            console.log(`  Type: ${anomaly.anomalyType}, Count: ${anomaly.count}`);
            if (anomaly.sampleValues.length > 0) {
                console.log(`  Samples: ${anomaly.sampleValues.join(', ')}`);
            }
            console.log();
        }

        // Check for duplicates
        console.log('=== DUPLICATE/ANOMALY ANALYSIS ===\n');
        const duplicates = await checkDuplicateRecords('site_visit_events');
        for (const dup of duplicates) {
            console.log(`Table: ${dup.table}, Field: ${dup.field}`);
            console.log(`  Type: ${dup.anomalyType}, Count: ${dup.count}`);
            console.log(`  Samples: ${dup.sampleValues.slice(0, 3).join(' | ')}`);
            console.log();
        }

        // Analyze bookings
        if (existingTables.includes('bookings')) {
            console.log('=== BOOKINGS QUALITY ANALYSIS ===\n');
            const bookingResults = await analyzeBookingDataQuality();

            for (const result of bookingResults) {
                console.log(`Field: ${result.field}`);
                console.log(`  Total: ${result.totalRows}, Completeness: ${result.completeness}%`);
                if (result.issues.length > 0) {
                    console.log(`  Issues: ${result.issues.join(', ')}`);
                }
                console.log();
            }
        }

        // Analyze patients
        if (existingTables.includes('patients')) {
            console.log('=== PATIENTS QUALITY ANALYSIS ===\n');
            const patientResults = await analyzePatientsDataQuality();

            for (const result of patientResults) {
                console.log(`Field: ${result.field}`);
                console.log(`  Total: ${result.totalRows}, Completeness: ${result.completeness}%`);
                if (result.issues.length > 0) {
                    console.log(`  Issues: ${result.issues.join(', ')}`);
                }
                console.log();
            }
        }

        console.log('=== ANALYSIS COMPLETE ===');
    } catch (error) {
        console.error('Error during analysis:', error);
    } finally {
        await pool.end();
    }
}

main();
