import { db } from '@/db/drizzle';
import { priceCatalogDoctorOverrides, priceCatalogEntries, procedures, staff } from '@/db/schema';
import { and, asc, eq, or, sql } from 'drizzle-orm';

async function test() {
  try {
    const rows = await db
      .select({
        id: priceCatalogDoctorOverrides.id,
        price_catalog_entry_id: priceCatalogDoctorOverrides.priceCatalogEntryId,
        procedure_id: sql<number>`COALESCE(${priceCatalogDoctorOverrides.procedureId}, ${priceCatalogEntries.id})`.as('procedure_id'),
        staff_id: priceCatalogDoctorOverrides.staffId,
        price: sql<number>`${priceCatalogDoctorOverrides.price}::float8`.as('price'),
        procedure_name: sql<string>`COALESCE(${priceCatalogEntries.procedureName}, ${procedures.name}, ${priceCatalogEntries.name})`.as('procedure_name'),
        staff_name: staff.name,
      })
      .from(priceCatalogDoctorOverrides)
      .leftJoin(procedures, eq(procedures.id, priceCatalogDoctorOverrides.procedureId))
      .innerJoin(priceCatalogEntries, eq(priceCatalogEntries.id, priceCatalogDoctorOverrides.priceCatalogEntryId))
      .innerJoin(staff, eq(staff.id, priceCatalogDoctorOverrides.staffId))
      .where(
        and(
          eq(priceCatalogDoctorOverrides.staffId, 13),
          or(
            eq(priceCatalogDoctorOverrides.procedureId, 209),
            eq(priceCatalogDoctorOverrides.priceCatalogEntryId, 209)
          )
        )
      )
      .orderBy(asc(staff.orderIndex), asc(staff.name));

    console.log('Query OK, rows:', rows.length);
    if (rows.length > 0) console.log(JSON.stringify(rows, null, 2));
  } catch (error: any) {
    console.error('QUERY FAILED:', error.message);
    if (error.code) console.error('PG code:', error.code);
    console.error('FULL:', error);
  }
  process.exit(0);
}

test();
