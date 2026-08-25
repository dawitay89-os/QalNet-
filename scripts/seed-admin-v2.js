/**
 * seed-admin-v2.js
 *
 * Seeds admin user using @node-rs/argon2 (Rust native, no node-gyp needed)
 * and pg (pure JS) — no dependency on broken argon2@0.31.2 native binding.
 */

require('dotenv').config({ path: 'apps/backend/.env' });
const { Client } = require('pg');
const { hashSync } = require('@node-rs/argon2');

const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL || 'danel@qalnet.com';
const ADMIN_PHONE = process.env.ADMIN_SEED_PHONE || '+251904556677';
const ADMIN_PIN = process.env.ADMIN_SEED_PIN || '4488';
const ADMIN_FIRST = process.env.ADMIN_SEED_FIRST || 'Danel';
const ADMIN_LAST = process.env.ADMIN_SEED_LAST || 'Temesgen';
const PADDED_PIN = `${ADMIN_PIN}QN${ADMIN_PIN}!`;

async function main() {
    if (!process.env.DATABASE_URL || !process.env.ARGON2_PEPPER) {
        throw new Error('DATABASE_URL and ARGON2_PEPPER must be set in .env');
    }

    const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 30000 });
    await client.connect();
    console.log('[seed] Connected to database');

    const input = PADDED_PIN + process.env.ARGON2_PEPPER;
    const passwordHash = hashSync(input, {
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
        hashLength: 32,
        saltLength: 16,
    });
    console.log('[seed] Password hash computed');

    try {
        await client.query('BEGIN');

        // Upsert admin user
        const res = await client.query(`
            INSERT INTO users (first_name, last_name, phone, email, password_hash, role, is_active)
            VALUES ($1, $2, $3, $4, $5, 'admin', TRUE)
            ON CONFLICT (email) DO UPDATE SET
                role          = 'admin',
                is_active     = TRUE,
                first_name    = EXCLUDED.first_name,
                last_name     = EXCLUDED.last_name,
                phone         = EXCLUDED.phone,
                password_hash = EXCLUDED.password_hash,
                updated_at    = NOW()
            RETURNING id, first_name, last_name, email, phone, role, is_active
        `, [ADMIN_FIRST, ADMIN_LAST, ADMIN_PHONE, ADMIN_EMAIL, passwordHash]);

        const user = res.rows[0];
        console.log('[seed] Admin upserted:', user.first_name, user.last_name, user.email);

        // Create related records if missing
        await client.query('INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [user.id]);
        await client.query('INSERT INTO credit_scores (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [user.id]);
        await client.query('INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [user.id]);

        // Demote other admins
        const demoted = await client.query("UPDATE users SET role = 'participant', updated_at = NOW() WHERE role = 'admin' AND id <> $1", [user.id]);
        console.log('[seed] Other admins demoted:', demoted.rowCount);

        await client.query('COMMIT');
        console.log('[seed] Done! Login with PIN', ADMIN_PIN, 'via POST /api/v1/auth/login');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        await client.end();
    }
}

main().catch(err => { console.error('[seed] FAILED:', err.message); process.exit(1); });
