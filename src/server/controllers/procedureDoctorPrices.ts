import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
    createProcedureDoctorPriceInService,
    deleteProcedureDoctorPriceInService,
    listPricingDoctorsInService,
    listProcedureDoctorPricesInService,
    ProcedureDoctorPricesDomainError,
    updateProcedureDoctorPriceInService,
} from '@/server/services/procedureDoctorPricesService';
import { verifyTokenFromRequest } from '@/server/services/authService';
import {
    procedureDoctorPriceCreateSchema,
    procedureDoctorPriceFiltersSchema,
    procedureDoctorPriceUpdateSchema,
} from '@/server/validators/procedureDoctorPrices';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
import { log } from '@/lib/logger';

function handleProcedureDoctorPriceError(error: unknown, fallbackMessage: string) {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof ProcedureDoctorPricesDomainError) {
        return NextResponse.json(
            {
                success: false,
                error: error.message,
            },
            { status: error.statusCode }
        );
    }

    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    log.error('Doctor prices controller error', {
        route: 'doctor-prices',
        error: errorMessage,
        stack: errorStack,
        fallbackMessage,
    });

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

export async function listPricingDoctors() {
    try {
        const doctors = await listPricingDoctorsInService();
        return NextResponse.json({ success: true, data: doctors });
    } catch (error) {
        return handleProcedureDoctorPriceError(error, 'Failed to fetch pricing doctors');
    }
}

export async function listProcedureDoctorPrices(request: Request) {
    try {
        const url = new URL(request.url);
        const filters = procedureDoctorPriceFiltersSchema.parse({
            staff_id:
                url.searchParams.get('staff_id') ?? url.searchParams.get('staffId') ?? undefined,
            procedure_id:
                url.searchParams.get('procedure_id') ??
                url.searchParams.get('procedureId') ??
                undefined,
        });

        const rows = await listProcedureDoctorPricesInService({
            staffId: filters.staff_id,
            procedureId: filters.procedure_id,
        });

        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return handleProcedureDoctorPriceError(error, 'Failed to fetch doctor prices');
    }
}

export async function createProcedureDoctorPrice(request: Request) {
    try {
        const payload = procedureDoctorPriceCreateSchema.parse(await request.json());
        const nextRequest = request as NextRequest;
        const user = verifyTokenFromRequest(nextRequest);
        const created = await createProcedureDoctorPriceInService(payload, {
            changedBy: user?.id ?? null,
            changedByName: user?.email ?? null,
            ipAddress:
                nextRequest.headers.get('x-forwarded-for') ??
                nextRequest.headers.get('x-real-ip') ??
                null,
            userAgent: nextRequest.headers.get('user-agent') ?? null,
        });
        // Invalidate price list cache when doctor prices change
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: created }, { status: 201 });
    } catch (error) {
        return handleProcedureDoctorPriceError(error, 'Failed to create doctor price');
    }
}

export async function updateProcedureDoctorPrice(request: Request, id: number) {
    try {
        const payload = procedureDoctorPriceUpdateSchema.parse(await request.json());
        const nextRequest = request as NextRequest;
        const user = verifyTokenFromRequest(nextRequest);
        const updated = await updateProcedureDoctorPriceInService(id, payload, {
            changedBy: user?.id ?? null,
            changedByName: user?.email ?? null,
            ipAddress:
                nextRequest.headers.get('x-forwarded-for') ??
                nextRequest.headers.get('x-real-ip') ??
                null,
            userAgent: nextRequest.headers.get('user-agent') ?? null,
        });
        // Invalidate price list cache when doctor prices change
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: updated });
    } catch (error) {
        return handleProcedureDoctorPriceError(error, 'Failed to update doctor price');
    }
}

export async function removeProcedureDoctorPrice(id: number, request: Request) {
    try {
        const nextRequest = request as NextRequest;
        const user = verifyTokenFromRequest(nextRequest);
        await deleteProcedureDoctorPriceInService(id, {
            changedBy: user?.id ?? null,
            changedByName: user?.email ?? null,
            ipAddress:
                nextRequest.headers.get('x-forwarded-for') ??
                nextRequest.headers.get('x-real-ip') ??
                null,
            userAgent: nextRequest.headers.get('user-agent') ?? null,
        });
        // Invalidate price list cache when doctor prices change
        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: { message: 'Doctor price deleted successfully' },
        });
    } catch (error) {
        return handleProcedureDoctorPriceError(error, 'Failed to delete doctor price');
    }
}
