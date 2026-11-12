import { sequelize } from '../src/db.js';
import { seedRunner } from './fake-data/index.js';

try {
  await seedRunner();
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
