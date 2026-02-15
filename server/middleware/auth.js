import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
if (!JWT_SECRET) {
    if (IS_PRODUCTION) {
        console.error(
            'JWT_SECRET is not set. Public API routes will continue to work, but auth token operations are disabled until JWT_SECRET is configured.'
        );
    } else {
        console.warn(
            '⚠️  JWT_SECRET not set — using insecure fallback for local development only.'
        );
    }
}
const EFFECTIVE_JWT_SECRET =
    JWT_SECRET || (IS_PRODUCTION ? null : 'dev-only-insecure-fallback-do-not-use-in-production');

export const generateToken = (user) => {
    if (!EFFECTIVE_JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, EFFECTIVE_JWT_SECRET, {
        expiresIn: '24h',
    });
};

export const verifyToken = (token) => {
    if (!EFFECTIVE_JWT_SECRET) {
        return null;
    }
    try {
        return jwt.verify(token, EFFECTIVE_JWT_SECRET);
    } catch {
        return null;
    }
};

/**
 * Permissions Map
 * Format: resource:action
 */
export const PERMISSIONS = {
    BOOKINGS_VIEW: 'bookings:view',
    BOOKINGS_EDIT: 'bookings:edit',
    SERVICES_MANAGE: 'services:manage',
    STAFF_MANAGE: 'staff:manage',
    NEWS_MANAGE: 'news:manage',
    IMAGES_MANAGE: 'images:manage',
    PAYMENTS_REFUND: 'payments:refund',
    ADMIN_MANAGE: 'admin:manage',
    SETTINGS_MANAGE: 'settings:manage',
    BOOKINGS_MANAGE: 'bookings:manage',
};

/**
 * Role to Permissions mapping
 */
const ROLE_PERMISSIONS = {
    superadmin: ['*'],
    admin: [
        PERMISSIONS.BOOKINGS_VIEW,
        PERMISSIONS.BOOKINGS_EDIT,
        PERMISSIONS.BOOKINGS_MANAGE,
        PERMISSIONS.SERVICES_MANAGE,
        PERMISSIONS.STAFF_MANAGE,
        PERMISSIONS.NEWS_MANAGE,
        PERMISSIONS.IMAGES_MANAGE,
        PERMISSIONS.PAYMENTS_REFUND,
        PERMISSIONS.SETTINGS_MANAGE,
    ],
    staff: [PERMISSIONS.BOOKINGS_VIEW, PERMISSIONS.NEWS_MANAGE],
};

export const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded) {
        return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }

    req.user = decoded;
    req._authorized = true;
    next();
};

/**
 * Check if the user has a specific permission.
 */
export const grant = (permission) => (req, res, next) => {
    // Always mark a route that includes grant as authorized (even if check fails later)
    req._authorized = true;

    if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];

    const hasPermission = userPermissions.includes('*') || userPermissions.includes(permission);

    if (!hasPermission) {
        return res
            .status(403)
            .json({ success: false, error: `Forbidden: Missing permission ${permission}` });
    }

    next();
};

export const adminOnly = (req, res, next) => {
    req._authorized = true;
    if (req.user?.role !== 'admin' && req.user?.role !== 'superadmin') {
        return res.status(403).json({ success: false, error: 'Admin access required' });
    }
    next();
};

/**
 * Explicitly mark a route as public.
 */
export const publicRoute = (req, res, next) => {
    req._authorized = true;
    next();
};

/**
 * Final guard middleware to ensure authorization was explicitly declared.
 * Should be placed right before the route handler.
 */
export const enforceAuth = (req, res, next) => {
    if (req._authorized !== true) {
        console.error(
            `SECURITY ERROR: Route ${req.method} ${req.originalUrl} has no explicit authorization declaration!`
        );
        return res.status(500).json({
            success: false,
            error: 'Internal Security Error: Route lacks explicit authorization',
        });
    }
    next();
};
