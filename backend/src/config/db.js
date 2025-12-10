import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'dadabase',
  password: process.env.DB_PASSWORD || 'ruslanchinazes',
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', () => {
  console.log('Подключение к базе данных PostgreSQL установлено');
});

pool.on('error', (err) => {
  console.error('Ошибка подключения к базе данных:', err);
});

export default pool;

