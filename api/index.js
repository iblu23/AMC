import app from '../server/index.js';

// Vercel serverless function handler
export default async function handler(req, res) {
    // Handle both Vercel's serverless format and Express
    if (typeof app === 'function') {
        return app(req, res);
    }
    
    // If app is an Express instance, use it directly
    app(req, res);
}
