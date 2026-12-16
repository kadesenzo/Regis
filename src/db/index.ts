import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function parseValidNeonUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Remove prefixos comuns copiados por engano do painel do Neon (ex: DATABASE_URL=... ou psql '...')
  cleaned = cleaned.replace(/^DATABASE_URL\s*=\s*/i, '').trim();
  cleaned = cleaned.replace(/^psql\s+/i, '').trim();
  if (
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('"') && cleaned.endsWith('"'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    const host = parsed.hostname.trim().toLowerCase();
    // Exige um host real (ex.: ep-xxx.neon.tech ou localhost), evitando placeholders como "base"
    if (!host || (!host.includes('.') && host !== 'localhost')) {
      return null;
    }
    if (!parsed.username || !parsed.pathname || parsed.pathname === '/') {
      return null;
    }
    return cleaned;
  } catch {
    return null;
  }
}

export function getActiveNeonUrl(): string | null {
  return parseValidNeonUrl(process.env['DATABASE_URL']);
}

export function getDatabaseMode(): 'neon' | 'integrated' {
  return getActiveNeonUrl() ? 'neon' : 'integrated';
}

export const createPool = () => {
  if (!global._postgresPool) {
    const rawDatabaseUrl = process.env['DATABASE_URL']?.trim();
    const neonUrl = getActiveNeonUrl();

    if (rawDatabaseUrl && !neonUrl) {
      console.warn(
        'DATABASE_URL ignorada porque não é uma URL PostgreSQL válida (esperado: postgresql://usuario:senha@host.neon.tech/banco). Usando banco integrado enquanto não for corrigida.',
      );
    }

    if (neonUrl) {
      global._postgresPool = new Pool({
        connectionString: neonUrl,
        ssl: neonUrl.includes('sslmode=disable') ? false : { rejectUnauthorized: true },
        max: 10,
        connectionTimeoutMillis: 15000,
        idleTimeoutMillis: 30000,
      });
    } else {
      global._postgresPool = new Pool({
        host: process.env['SQL_HOST'],
        user: process.env['SQL_USER'],
        password: process.env['SQL_PASSWORD'],
        database: process.env['SQL_DB_NAME'],
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
