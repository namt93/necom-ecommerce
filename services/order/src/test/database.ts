import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sequelize } from '../db.js';

const FILES_DIR = path.resolve(__dirname, '../../db/migrations/files');
const BASELINE_FILES = ['db_schema_20261230.sql', 'lookup.sql'];

type QueryableConnection = { query: (sql: string) => Promise<unknown> };

export function setupOrderSchema(): void {
  const schema = `e2e_${randomUUID().replaceAll('-', '')}`;
  const lookup = `${schema}_lookup`;
  const hookName = `search-path-${schema}`;

  beforeAll(async () => {
    sequelize.addHook('afterConnect', hookName, async (connection: unknown): Promise<void> => {
      await (connection as QueryableConnection).query(`SET search_path TO ${schema}`);
    });
    await sequelize.query(`CREATE SCHEMA ${schema}`);
    for (const file of BASELINE_FILES) {
      const sql = await readFile(path.join(FILES_DIR, file), 'utf8');
      await sequelize.query(sql.replace(/\blookup\b/g, lookup));
    }
  });

  beforeEach(async () => {
    await sequelize.query('TRUNCATE carts CASCADE');
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await sequelize.query(`DROP SCHEMA ${schema}, ${lookup} CASCADE`);
    sequelize.removeHook('afterConnect', hookName);
    await sequelize.close();
  });
}
