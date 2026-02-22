import { NextResponse } from 'next/server';
import { FORM_SCHEMAS } from '../schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
    const schemas: Record<string, { fields: Array<{ name: string; type: string; description: string }> }> = {};

    for (const [schemaName, schema] of Object.entries(FORM_SCHEMAS)) {
        schemas[schemaName] = {
            fields: Object.entries(schema.fields).map(([name, info]) => ({
                name,
                type: info.type,
                description: info.description,
            })),
        };
    }

    return NextResponse.json({ success: true, data: schemas });
}
