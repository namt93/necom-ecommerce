import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Sequelize, Transaction } from 'sequelize';
import { sequelize } from '../db.js';

const DB_DIR = path.resolve(__dirname, '../../db/migrations');
const BASELINE_FILE = 'db_schema_20261117.sql';
const MIGRATION_PATTERN = /^\d{14}-.+\.ts$/;

type Step = (context: { sequelize: Sequelize; transaction: Transaction }) => Promise<void>;
type Migration = { up: Step; down: Step };
type QueryableConnection = { query: (sql: string) => Promise<unknown> };

export async function loadMigration(name: string): Promise<Migration> {
  return (await import(path.join(DB_DIR, name))) as Migration;
}

async function buildSchema(): Promise<void> {
  await sequelize.query(await readFile(path.join(DB_DIR, 'files', BASELINE_FILE), 'utf8'));
  const names = (await readdir(DB_DIR)).filter((name) => MIGRATION_PATTERN.test(name)).sort();
  for (const name of names) {
    const { up } = await loadMigration(name);
    await sequelize.transaction((transaction) => up({ sequelize, transaction }));
  }
}

export function setupUserSchema(): void {
  const schema = `e2e_${randomUUID().replaceAll('-', '')}`;
  const hookName = `search-path-${schema}`;

  beforeAll(async () => {
    sequelize.addHook('afterConnect', hookName, async (connection: unknown): Promise<void> => {
      await (connection as QueryableConnection).query(`SET search_path TO ${schema}`);
    });
    await sequelize.query(`CREATE SCHEMA ${schema}`);
    await buildSchema();
  });

  beforeEach(async () => {
    await sequelize.query('TRUNCATE users, user_addresses');
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await sequelize.query(`DROP SCHEMA ${schema} CASCADE`);
    sequelize.removeHook('afterConnect', hookName);
    await sequelize.close();
  });
}
