import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import { parseValidNeonUrl } from './index.ts';

dotenv.config();

const neonUrl = parseValidNeonUrl(process.env['DATABASE_URL']);

const dbCredentials = neonUrl
  ? { url: neonUrl }
  : (() => {
      const sqlHost = process.env['SQL_HOST'];
      const sqlDbName = process.env['SQL_DB_NAME'];
      const user = process.env['SQL_ADMIN_USER'];
      const password = process.env['SQL_ADMIN_PASSWORD'];

      if (!sqlHost) throw new Error('DATABASE_URL válida ou SQL_HOST deve estar configurado.');
      if (!sqlDbName) throw new Error('DATABASE_URL válida ou SQL_DB_NAME deve estar configurado.');
      if (!user) throw new Error('DATABASE_URL válida ou SQL_ADMIN_USER deve estar configurado.');
      if (!password)
        throw new Error('DATABASE_URL válida ou SQL_ADMIN_PASSWORD deve estar configurado.');

      return {
        host: sqlHost,
        user,
        password,
        database: sqlDbName,
        ssl: false as const,
      };
    })();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials,
  verbose: true,
});
