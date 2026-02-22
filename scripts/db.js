import pg from 'pg';

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const config = DATABASE_URL
    ? {
          connectionString: DATABASE_URL,
          ssl:
              process.env.DB_SSL === 'false'
                  ? false
                  : DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1')
                    ? false
                    : { rejectUnauthorized: false },
      }
    : {
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT || '5432'),
          database: process.env.DB_NAME || 'amc',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      };

const pool = new pg.Pool({
    ...config,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 20000,
});

export async function query(text, params) {
    return pool.query(text, params);
}

export async function end() {
    await pool.end();
}

export { pool };

export default {
    query,
    end,
    pool,
};
