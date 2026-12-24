import type { MigrationContext } from './steps/index.js';

export async function up({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query(
    `ALTER TABLE option_values
      ADD COLUMN hex_code varchar(7),
      ADD CONSTRAINT option_values_hex_code_check
        CHECK (hex_code IS NULL OR hex_code ~ '^#[0-9A-Fa-f]{6}$')`,
    { transaction }
  );
}

export async function down({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query(
    `ALTER TABLE option_values
      DROP CONSTRAINT option_values_hex_code_check,
      DROP COLUMN hex_code`,
    { transaction }
  );
}
