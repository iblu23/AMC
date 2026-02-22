export const dynamic = 'force-dynamic';

export async function GET() {
    return Response.json({
        message: 'AMC API',
        version: '1.0.0',
        endpoints: {
            contact: '/api/contact',
            data: '/api/data',
            bookings: '/api/bookings',
            services: '/api/services',
            staff: '/api/staff',
            news: '/api/news',
            images: '/api/images',
            auth: '/api/auth',
            payments: '/api/payments',
        },
    });
}
