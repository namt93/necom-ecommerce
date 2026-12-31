import { QueryTypes } from 'sequelize';

import { config } from './config.js';
import { connectDb, sequelize } from './db.js';

afterAll(async () => {
  await sequelize.close();
});

describe('connectDb', () => {
  it("connects to the order service's own database", async () => {
    await connectDb();

    const rows = await sequelize.query('SELECT current_database() AS name', {
      type: QueryTypes.SELECT,
    });
    expect(rows).toEqual([{ name: config.db.name }]);
  });
});
