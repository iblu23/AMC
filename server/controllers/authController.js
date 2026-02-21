import bcrypt from 'bcryptjs';
import db from '../config/database.js';
import { generateToken, verifyToken } from '../middleware/auth.js';

/**
 * Validate password strength.
 * Returns null if valid, or an error message string.
 */
function validatePassword(password) {
    if (!password || password.length < 12) return 'Password must be at least 12 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain a number';
    return null;
}

/**
 * Admin login
 * POST /api/auth/login
 */
export const login = async (req, res) => {
    // Defensive: ensure JWT is configured before processing
    if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
        console.error('Login attempted but JWT_SECRET not configured');
        return res.status(500).json({
            success: false,
            error: 'Server configuration error: JWT_SECRET not set',
        });
    }

    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res
                .status(400)
                .json({ success: false, error: 'Email and password are required' });
        }

        let rows;
        try {
            const result = await db.query(
                'SELECT * FROM admin_users WHERE email = $1 AND is_active = 1',
                [email]
            );
            rows = result.rows;
        } catch (dbError) {
            console.error('Database query failed:', dbError.message);
            return res.status(500).json({
                success: false,
                error: 'Database connection failed',
                detail: process.env.NODE_ENV === 'production' ? undefined : dbError.message,
            });
        }

        const user = rows[0];

        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        if (!isValidPassword) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        // Update last login (non-critical)
        try {
            await db.query('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [
                user.id,
            ]);
        } catch (updateError) {
            console.warn('Failed to update last_login:', updateError.message);
        }

        let token;
        try {
            token = generateToken(user);
        } catch (tokenError) {
            console.error('Token generation failed:', tokenError.message);
            console.error('JWT_SECRET defined:', !!process.env.JWT_SECRET);
            return res.status(500).json({
                success: false,
                error: 'Token generation failed',
                detail: tokenError.message,
            });
        }

        res.json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                },
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, error: 'Login failed' });
    }
};

/**
 * Create admin user (first user or by existing admin)
 * POST /api/auth/register
 */
export const register = async (req, res) => {
    try {
        const { email, password, name, role = 'admin' } = req.body;

        if (!email || !password || !name) {
            return res
                .status(400)
                .json({ success: false, error: 'Email, password, and name are required' });
        }

        // Password strength check
        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({ success: false, error: passwordError });
        }

        // Only allow public registration when no admin users exist (first-time setup).
        // Subsequent registrations require an authenticated admin/superadmin.
        const { rows: countRows } = await db.query('SELECT COUNT(*) as count FROM admin_users');
        const adminCount = parseInt(countRows[0].count);

        if (adminCount > 0) {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return res
                    .status(403)
                    .json({ success: false, error: 'Registration requires admin authentication' });
            }
            const decoded = verifyToken(authHeader.split(' ')[1]);
            if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'superadmin')) {
                return res
                    .status(403)
                    .json({ success: false, error: 'Only admins can register new users' });
            }
        }

        // Restrict allowed roles
        const allowedRoles = ['admin', 'staff'];
        const safeRole = allowedRoles.includes(role) ? role : 'staff';

        // Check if email already exists
        const { rows: existingRows } = await db.query(
            'SELECT id FROM admin_users WHERE email = $1',
            [email]
        );
        if (existingRows[0]) {
            return res.status(400).json({ success: false, error: 'Email already registered' });
        }

        const password_hash = await bcrypt.hash(password, 12);

        const { rows: insertRows } = await db.query(
            'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
            [email, password_hash, name, safeRole]
        );

        const newUser = insertRows[0];
        const token = generateToken(newUser);

        res.status(201).json({
            success: true,
            data: { token, user: newUser },
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, error: 'Registration failed' });
    }
};

/**
 * Get current user
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
    try {
        const { rows } = await db.query(
            'SELECT id, email, name, role, last_login FROM admin_users WHERE id = $1',
            [req.user.id]
        );
        const user = rows[0];

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        res.json({ success: true, data: user });
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch user' });
    }
};

/**
 * Change password
 * PUT /api/auth/password
 */
export const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;

        if (!current_password || !new_password) {
            return res
                .status(400)
                .json({ success: false, error: 'Current and new password are required' });
        }

        const passwordError = validatePassword(new_password);
        if (passwordError) {
            return res.status(400).json({ success: false, error: passwordError });
        }

        const { rows } = await db.query('SELECT * FROM admin_users WHERE id = $1', [req.user.id]);
        const user = rows[0];

        const isValid = await bcrypt.compare(current_password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ success: false, error: 'Current password is incorrect' });
        }

        const new_hash = await bcrypt.hash(new_password, 12);
        await db.query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [
            new_hash,
            req.user.id,
        ]);

        res.json({ success: true, message: 'Password updated successfully' });
    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ success: false, error: 'Failed to change password' });
    }
};
