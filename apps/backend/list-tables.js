const fs = require('fs');
const path = require('path');
const postgres = require('postgres');

const envPath = path.resolve(__dirname, '.env');
const env = fs.readFileSync(envPath, 'utf8');
const m = env.match(/^DATABASE_URL=(.+)$/m);
if (!m) { console.log('no DATABASE_URL'); process.exit(1); }
const url = m[1].trim().replace(/^"|"$/g, '');
const sql = postgres(url, { ssl: { rejectUnauthorized: false } });

(async () => {
  try {
    const tables = await sql`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;
    console.log('=== TABLES ===');
    for (const t of tables) {
      const count = await sql`SELECT count(*) as c FROM ${sql.unsafe(t.tablename)}`;
      console.log(`${t.tablename}: ${count[0].c} rows`);
    }
  } catch (e) { console.log('ERR:', e.message); }
  await sql.end();
  process.exit(0);
})().catch(async (e) => { console.log('FATAL:', e.message); try { await sql.end(); } catch {} process.exit(1); });
