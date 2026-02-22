#!/usr/bin/env tsx
/**
 * Drizzle Migration Validation Script
 *
 * Validates that Drizzle ORM setup matches existing database schema
 * and that both typed Drizzle and raw SQL through the Drizzle pool work correctly.
 */

import { config } from 'dotenv';
import { count, sql } from 'drizzle-orm';

config({ path: '.env.local' });
config();

type DrizzleModule = typeof import('../src/db/drizzle');
type SchemaModule = typeof import('../src/db/schema');

let db: DrizzleModule['db'];
let rawQuery: DrizzleModule['query'];
let schema: SchemaModule;

interface ValidationResult {
    test: string;
    status: 'pass' | 'fail';
    message: string;
    details?: string;
}

const results: ValidationResult[] = [];

async function initDbContext(): Promise<void> {
    const [drizzleModule, schemaModule] = await Promise.all([
        import('../src/db/drizzle'),
        import('../src/db/schema'),
    ]);

    db = drizzleModule.db;
    rawQuery = drizzleModule.query;
    schema = schemaModule;
}

function logResult(result: ValidationResult) {
    results.push(result);
    const icon = result.status === 'pass' ? '✅' : '❌';
    console.log(`${icon} ${result.test}: ${result.message}`);
    if (result.details) {
        console.log(`   ${result.details}`);
    }
}

async function testDrizzleConnection(): Promise<void> {
    await db.select().from(schema.staff).limit(1);
    logResult({
        test: 'Drizzle Connection',
        status: 'pass',
        message: 'Drizzle ORM connected successfully',
    });
}

async function testRawSqlConnection(): Promise<void> {
    await rawQuery('SELECT 1 as test');
    logResult({
        test: 'Raw SQL Connection',
        status: 'pass',
        message: 'Raw SQL query() via Drizzle pool works',
    });
}

async function testTableCounts(): Promise<void> {
    const tables = [
        { name: 'staff', table: schema.staff },
        { name: 'news', table: schema.news },
        { name: 'services', table: schema.services },
        { name: 'procedures', table: schema.procedures },
        { name: 'bookings', table: schema.bookings },
        { name: 'patients', table: schema.patients },
        { name: 'testimonials', table: schema.testimonials },
        { name: 'gallery_sections', table: schema.gallerySections },
    ];

    for (const table of tables) {
        try {
            const drizzleCountResult = await db.select({ count: count() }).from(table.table);
            const { rows: rawCountResult } = await rawQuery(
                `SELECT COUNT(*) AS count FROM ${table.name}`
            );

            const drizzleCount = Number(drizzleCountResult[0]?.count ?? 0);
            const rawCount = Number(rawCountResult[0]?.count ?? 0);

            if (drizzleCount !== rawCount) {
                logResult({
                    test: `Table Count: ${table.name}`,
                    status: 'fail',
                    message: 'Count mismatch',
                    details: `Drizzle: ${drizzleCount}, Raw SQL: ${rawCount}`,
                });
                continue;
            }

            logResult({
                test: `Table Count: ${table.name}`,
                status: 'pass',
                message: `Counts match (${drizzleCount} rows)`,
            });
        } catch (error) {
            logResult({
                test: `Table Count: ${table.name}`,
                status: 'fail',
                message: 'Error checking count',
                details: error instanceof Error ? error.message : String(error),
            });
        }
    }
}

async function testBasicQueries(): Promise<void> {
    try {
        const staffRows = await db.select().from(schema.staff).limit(5);
        logResult({
            test: 'Basic SELECT Query',
            status: 'pass',
            message: `Retrieved ${staffRows.length} staff members`,
        });
    } catch (error) {
        logResult({
            test: 'Basic SELECT Query',
            status: 'fail',
            message: 'SELECT query failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const newsWithAuthor = await db
            .select({
                id: schema.news.id,
                title: schema.news.title,
                authorName: schema.staff.name,
            })
            .from(schema.news)
            .leftJoin(schema.staff, sql`${schema.news.authorId} = ${schema.staff.id}`)
            .limit(5);

        logResult({
            test: 'JOIN Query',
            status: 'pass',
            message: `Retrieved ${newsWithAuthor.length} news with authors`,
        });
    } catch (error) {
        logResult({
            test: 'JOIN Query',
            status: 'fail',
            message: 'JOIN query failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }

    try {
        const activeStaff = await db
            .select()
            .from(schema.staff)
            .where(sql`${schema.staff.isActive} = 1`)
            .limit(5);

        logResult({
            test: 'WHERE Query',
            status: 'pass',
            message: `Retrieved ${activeStaff.length} active staff`,
        });
    } catch (error) {
        logResult({
            test: 'WHERE Query',
            status: 'fail',
            message: 'WHERE query failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }
}

async function runValidation(): Promise<void> {
    console.log('🔍 Starting Drizzle Migration Validation...\n');

    try {
        await initDbContext();
        await testDrizzleConnection();
        await testRawSqlConnection();
        await testTableCounts();
        await testBasicQueries();

        console.log('\n📊 Validation Summary:');
        console.log(`Total Tests: ${results.length}`);

        const passed = results.filter((r) => r.status === 'pass').length;
        const failed = results.filter((r) => r.status === 'fail').length;
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);

        if (failed > 0) {
            process.exitCode = 1;
            console.log('\n❌ Validation failed.');
            return;
        }

        console.log('\n✨ All validations passed! Drizzle ORM is ready to use.');
    } catch (error) {
        console.error('\n❌ Validation script failed with error:');
        console.error(error);
        process.exitCode = 1;
    }
}

void runValidation();
