import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    client_encoding: 'UTF8'
});

pool.on('error', err => {
    console.error('Ошибка PostgreSQL в Memes Service:', err);
});

export default pool;