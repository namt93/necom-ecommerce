import type { MigrationContext } from './steps/index.js';

export async function up({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query(
    'ALTER TABLE product_images ADD COLUMN option_value_id integer REFERENCES option_values (id)',
    { transaction }
  );
  await sequelize.query(
    'CREATE INDEX product_images_option_value_id_idx ON product_images (option_value_id)',
    { transaction }
  );
}

export async function down({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query('DROP INDEX product_images_option_value_id_idx', { transaction });
  await sequelize.query('ALTER TABLE product_images DROP COLUMN option_value_id', {
    transaction,
  });
}
