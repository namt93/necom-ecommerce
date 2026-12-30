import type { MigrationContext } from './steps/index.js';

export async function up({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query(
    `CREATE TABLE user_addresses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id varchar(255) NOT NULL,
      recipient_name varchar(255) NOT NULL,
      phone varchar(20) NOT NULL,
      address_line varchar(255) NOT NULL,
      ward varchar(100) NOT NULL,
      province varchar(100) NOT NULL,
      is_default boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    { transaction }
  );
  await sequelize.query('CREATE INDEX user_addresses_user_id_idx ON user_addresses (user_id)', {
    transaction,
  });
  await sequelize.query(
    'CREATE UNIQUE INDEX user_addresses_user_id_default_idx ON user_addresses (user_id) WHERE is_default',
    { transaction }
  );
}

export async function down({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query('DROP TABLE user_addresses', { transaction });
}
