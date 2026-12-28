import { pool } from './db';

export const handler = async () => {
  const { rows } = await pool.query('SELECT id, title FROM items ORDER BY id DESC LIMIT 100');
  return rows;
};
