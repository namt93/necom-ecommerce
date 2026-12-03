import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { QueryInterface } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './db.js';

type MigrationModule = {
  up: (params: { context: QueryInterface }) => Promise<void>;
  down: (params: { context: QueryInterface }) => Promise<void>;
};

const umzug = new Umzug<QueryInterface>({
  migrations: {
    glob: ['*.ts', { cwd: path.resolve(import.meta.dirname, '../migrations') }],
    resolve: ({ name, path: filePath, context }) => {
      const load = async (): Promise<MigrationModule> => {
        const migration: MigrationModule = await import(pathToFileURL(filePath ?? name).href);
        return migration;
      };
      return {
        name,
        up: async () => (await load()).up({ context }),
        down: async () => (await load()).down({ context }),
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

const command = process.argv[2];

try {
  if (command === 'up') {
    await umzug.up();
  } else if (command === 'down') {
    await umzug.down();
  } else {
    throw new Error('Usage: migrate.ts <up|down>');
  }
} finally {
  await sequelize.close();
}
