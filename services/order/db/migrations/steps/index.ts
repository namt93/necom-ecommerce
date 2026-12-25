import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { QueryTypes, type Sequelize, type Transaction } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';

export type MigrationContext = {
  sequelize: Sequelize;
  transaction: Transaction;
};

type MigrationModule = {
  up: (context: MigrationContext) => Promise<void>;
  down: (context: MigrationContext) => Promise<void>;
};

const BASELINE_FILE: string | null = null;
const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '..');

export async function runSQLMigrations(sequelize: Sequelize): Promise<void> {
  if (BASELINE_FILE === null) {
    console.log('Baseline skipped: this service has no baseline file yet');
    return;
  }

  const [{ count }] = await sequelize.query<{ count: string }>(
    "SELECT count(*) AS count FROM information_schema.tables WHERE table_schema = 'public' AND table_name <> 'SequelizeMeta'",
    { type: QueryTypes.SELECT }
  );

  if (Number(count) > 0) {
    console.log('Baseline skipped: the public schema already has tables');
    return;
  }

  const sql = await readFile(path.join(MIGRATIONS_DIR, 'files', BASELINE_FILE), 'utf8');
  await sequelize.transaction(async (transaction) => {
    await sequelize.query(sql, { transaction });
  });
  console.log(`Baseline ${BASELINE_FILE} applied`);
}

export async function runMigrations(
  sequelize: Sequelize,
  upOrDown: (umzug: Umzug) => Promise<unknown>
): Promise<void> {
  const load = async (filePath: string): Promise<MigrationModule> => {
    const migration: MigrationModule = await import(pathToFileURL(filePath).href);
    return migration;
  };

  const umzug = new Umzug({
    migrations: {
      glob: ['*.ts', { cwd: MIGRATIONS_DIR }],
      resolve: ({ name, path: filePath }) => {
        if (!filePath) {
          throw new Error(`Migration ${name} has no file path`);
        }
        return {
          name,
          up: async () =>
            sequelize.transaction(async (transaction) =>
              (await load(filePath)).up({ sequelize, transaction })
            ),
          down: async () =>
            sequelize.transaction(async (transaction) =>
              (await load(filePath)).down({ sequelize, transaction })
            ),
        };
      },
    },
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });

  try {
    await upOrDown(umzug);
  } finally {
    await sequelize.close();
  }
}
