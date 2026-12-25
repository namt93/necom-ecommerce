import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../db.js';
import { loadMigration, setupUserSchema } from '../../../test/database.js';

const indexNames = async (): Promise<unknown[]> => {
  const rows = await sequelize.query<{ indexname: string }>(
    "SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() AND tablename = 'user_addresses' ORDER BY indexname",
    { type: QueryTypes.SELECT }
  );
  return rows.map((row) => row.indexname);
};

const INDEXES = [
  'user_addresses_pkey',
  'user_addresses_user_id_default_idx',
  'user_addresses_user_id_idx',
];

describe('create user addresses migration', () => {
  setupUserSchema();

  it('goes up, down and up again', async () => {
    const { up, down } = await loadMigration('20261225100000-create-user-addresses.ts');

    await expect(indexNames()).resolves.toEqual(INDEXES);
    await sequelize.transaction((transaction) => down({ sequelize, transaction }));
    await expect(indexNames()).resolves.toEqual([]);
    await sequelize.transaction((transaction) => up({ sequelize, transaction }));
    await expect(indexNames()).resolves.toEqual(INDEXES);
  });
});
