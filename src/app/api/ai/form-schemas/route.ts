import { NextResponse } from 'next/server';
import { FORM_SCHEMAS } from '../schemas';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler() {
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

export const GET = withErrorHandling(GETHandler, { route: '/api/ai/form-schemas' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
