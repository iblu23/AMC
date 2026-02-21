/**
 * CSRF protection middleware.
 *
 * Requires mutation requests (POST, PUT, PATCH, DELETE) to include
 * the `X-Requested-With: XMLHttpRequest` header.  This header cannot
 * be set by cross-origin HTML forms or simple CORS requests, so its
 * presence proves the request was made by JavaScript running on an
 * allowed origin (which is already validated by the CORS middleware).
 *
 * Safe methods (GET, HEAD, OPTIONS) are passed through.
 * The Stripe webhook endpoint is excluded because Stripe sends its
 * own signature header for verification.
 */
export const csrfProtection = (req, res, next) => {
    // Safe / read-only methods — no CSRF risk
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

    // Stripe webhooks use their own signature verification
    if (req.path === '/payments/webhook' || req.path === '/api/payments/webhook') {
        return next();
    }

    const xrw = req.headers['x-requested-with'];
    if (xrw !== 'XMLHttpRequest') {
        return res.status(403).json({
            success: false,
            error: 'Forbidden: missing X-Requested-With header',
        });
    }
    next();
};
