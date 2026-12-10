// Creates (or promotes) the admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
// Register never creates admins, so this is the only way to get one.
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import pg from 'pg';

const { DATABASE_URL, ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error('Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before seeding.');
}
if (ADMIN_PASSWORD.length < 8) {
  throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
}

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();

const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
await client.query(
  `INSERT INTO users (id, name, email, password_hash, role)
   VALUES ($1, $2, $3, $4, 'ADMIN')
   ON CONFLICT (email) DO UPDATE SET role = 'ADMIN', password_hash = EXCLUDED.password_hash`,
  [randomUUID(), ADMIN_NAME, ADMIN_EMAIL.trim().toLowerCase(), passwordHash],
);
await client.end();

console.log(`Admin account ready: ${ADMIN_EMAIL}`);
