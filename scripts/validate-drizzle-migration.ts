#!/usr/bin/env tsx
/**
 * Drizzle Migration Validation Script
 *
 * Validates that Drizzle ORM setup matches existing database schema
 * and that both old (pg) and new (Drizzle) clients work correctly.
 */

import { config } from 'dotenv';

config({ path: '.env.local' });
config();

import { sql, count } from 'drizzle-orm';

type DrizzleModule = typeof import('../src/db/drizzle');
type LegacyDbModule = typeof import('../src/lib/db');
type SchemaModule = typeof import('../src/db/schema');

let db: DrizzleModule['db'];
let oldQuery: LegacyDbModule['query'];
let schema: SchemaModule;

async function initDbContext(): Promise<void> {
    const [drizzleModule, legacyDbModule, schemaModule] = await Promise.all([
        import('../src/db/drizzle'),
        import('../src/lib/db'),
        import('../src/db/schema'),
    ]);

    db = drizzleModule.db;
    oldQuery = legacyDbModule.query;
    schema = schemaModule;
}

interface ValidationResult {
    test: string;
    status: 'pass' | 'fail';
    message: string;
    details?: string;
}

const results: ValidationResult[] = [];

function logResult(result: ValidationResult) {
    results.push(result);
    const icon = result.status === 'pass' ? '✅' : '❌';
    console.log(`${icon} ${result.test}: ${result.message}`);
    if (result.details) {
        console.log(`   ${result.details}`);
    }
}

async function testDrizzleConnection(): Promise<void> {
    try {
        await db.select().from(schema.staff).limit(1);
        logResult({
            test: 'Drizzle Connection',
            status: 'pass',
            message: 'Drizzle ORM connected successfully',
        });
    } catch (error) {
        logResult({
            test: 'Drizzle Connection',
            status: 'fail',
            message: 'Failed to connect via Drizzle',
            details: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}

async function testLegacyConnection(): Promise<void> {
    try {
        await oldQuery('SELECT 1 as test');
        logResult({
            test: 'Legacy pg Connection',
            status: 'pass',
            message: 'Legacy pg query() still works (backward compatible)',
        });
    } catch (error) {
        logResult({
            test: 'Legacy pg Connection',
            status: 'fail',
            message: 'Legacy pg connection broken',
            details: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}

async function testTableCounts(): Promise<void> {
    const tables = [
        { name: 'staff', schema: schema.staff },
        { name: 'news', schema: schema.news },
        { name: 'services', schema: schema.services },
        { name: 'procedures', schema: schema.procedures },
        { name: 'bookings', schema: schema.bookings },
        { name: 'patients', schema: schema.patients },
        { name: 'testimonials', schema: schema.testimonials },
        { name: 'gallery_sections', schema: schema.gallerySections },
    ];

    for (const table of tables) {
        try {
            const drizzleResult = await db.select({ count: count() }).from(table.schema);

            const { rows: pgResult } = await oldQuery(
                `SELECT COUNT(*) as count FROM ${table.name}`
            );

            const drizzleCount = Number(drizzleResult[0]?.count || 0);
            const pgCount = Number(pgResult[0]?.count || 0);

            if (drizzleCount === pgCount) {
                logResult({
                    test: `Table Count: ${table.name}`,
                    status: 'pass',
                    message: `Counts match (${drizzleCount} rows)`,
                });
            } else {
                logResult({
                    test: `Table Count: ${table.name}`,
                    status: 'fail',
                    message: `Count mismatch`,
                    details: `Drizzle: ${drizzleCount}, pg: ${pgCount}`,
                });
            }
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
    // Test SELECT
    try {
        const staff = await db.select().from(schema.staff).limit(5);

        if (staff.length >= 0) {
            logResult({
                test: 'Basic SELECT Query',
                status: 'pass',
                message: `Retrieved ${staff.length} staff members`,
            });
        }
    } catch (error) {
        logResult({
            test: 'Basic SELECT Query',
            status: 'fail',
            message: 'SELECT query failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }

    // Test JOIN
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

    // Test WHERE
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

async function testSchemaTypes(): Promise<void> {
    try {
        // Verify TypeScript types are properly generated
        const staffMember = await db.select().from(schema.staff).limit(1);

        if (staffMember.length > 0) {
            const first = staffMember[0];

            // Check critical fields exist with correct types
            const hasId = typeof first.id === 'number';
            const hasName = typeof first.name === 'string';
            const hasEmail = first.email === null || typeof first.email === 'string';

            if (hasId && hasName && hasEmail) {
                logResult({
                    test: 'Schema Types',
                    status: 'pass',
                    message: 'TypeScript types correctly inferred from schema',
                });
            } else {
                logResult({
                    test: 'Schema Types',
                    status: 'fail',
                    message: 'Type inference issue detected',
                });
            }
        } else {
            logResult({
                test: 'Schema Types',
                status: 'pass',
                message: 'No data to validate types (empty table)',
            });
        }
    } catch (error) {
        logResult({
            test: 'Schema Types',
            status: 'fail',
            message: 'Type validation failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }
}

async function testRelations(): Promise<void> {
    try {
        // Test that Drizzle relations are properly defined
        const newsWithRelations = await db.query.news.findFirst({
            with: {
                author: true,
            },
        });

        logResult({
            test: 'Drizzle Relations',
            status: 'pass',
            message: 'Relational queries working correctly',
            details: newsWithRelations
                ? `Found news "${newsWithRelations.title}"`
                : 'No news found',
        });
    } catch (error) {
        logResult({
            test: 'Drizzle Relations',
            status: 'fail',
            message: 'Relational query failed',
            details: error instanceof Error ? error.message : String(error),
        });
    }
}

async function main() {
    console.log('\n🔍 Drizzle ORM Migration Validation\n');
    console.log('━'.repeat(50));
    console.log('\n');

    try {
        await initDbContext();

        // Core connectivity tests
        await testDrizzleConnection();
        await testLegacyConnection();

        console.log('\n');

        // Data integrity tests
        await testTableCounts();

        console.log('\n');

        // Query functionality tests
        await testBasicQueries();

        console.log('\n');

        // Type safety and relations
        await testSchemaTypes();
        await testRelations();

        console.log('\n');
        console.log('━'.repeat(50));

        // Summary
        const passed = results.filter((r) => r.status === 'pass').length;
        const failed = results.filter((r) => r.status === 'fail').length;
        const total = results.length;

        console.log(`\n📊 Results: ${passed}/${total} tests passed`);

        if (failed === 0) {
            console.log('\n✨ All validations passed! Drizzle ORM is ready to use.');
            console.log('\nNext steps:');
            console.log(
                '  1. Start migrating routes using the patterns in DRIZZLE_MIGRATION_GUIDE.md'
            );
            console.log('  2. Begin with simple GET routes');
            console.log('  3. Test each route thoroughly before moving to the next');
            process.exit(0);
        } else {
            console.log(`\n⚠️  ${failed} test(s) failed. Please review errors above.`);
            process.exit(1);
        }
    } catch (error) {
        console.error('\n❌ Fatal error during validation:', error);
        process.exit(1);
    }
}

main();
