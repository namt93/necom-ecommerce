import { sequelize } from '../src/db.js';
import { runMigrations, runSQLMigrations } from './migrations/steps/index.js';

const command = process.argv[2];

if (command !== 'up' && command !== 'down') {
  console.error('Usage: tsx db/migrate.ts <up|down>');
  process.exit(1);
}

try {
  if (command === 'up') {
    await runSQLMigrations(sequelize);
    await runMigrations(sequelize, (umzug) => umzug.up());
  } else {
    await runMigrations(sequelize, (umzug) => umzug.down());
  }
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
