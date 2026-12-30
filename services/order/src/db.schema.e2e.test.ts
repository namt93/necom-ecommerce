import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { QueryTypes } from 'sequelize';

import { sequelize } from './db.js';

type QueryableConnection = { query: (sql: string) => Promise<unknown> };
type Row = Record<string, string | number | null>;

const BASELINE = path.resolve(__dirname, '../db/migrations/files/db_schema_20261230.sql');
const SCHEMA = `e2e_${randomUUID().replaceAll('-', '')}`;
const LOOKUP = `${SCHEMA}_lookup`;
const USER_ID = 'auth0|user-1';

const insert = async (table: string, row: Row): Promise<string> => {
  const columns = Object.keys(row);
  const values = columns.map((column) => `:${column}`);
  const [created] = await sequelize.query<{ id: string }>(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')}) RETURNING *`,
    { replacements: row, type: QueryTypes.SELECT }
  );
  return created.id;
};

const statusId = async (type: string, name: string): Promise<string> => {
  const [status] = await sequelize.query<{ id: string }>(
    `SELECT id FROM ${LOOKUP}.statuses WHERE type = :type AND name = :name`,
    { replacements: { type, name }, type: QueryTypes.SELECT }
  );
  return status.id;
};

const orderRow = async (overrides: Row = {}): Promise<Row> => ({
  order_number: randomUUID().slice(0, 20),
  user_id: USER_ID,
  idempotency_key: randomUUID(),
  status_id: await statusId('order', 'PENDING'),
  subtotal: 300_000,
  shipping_fee: 30_000,
  total: 330_000,
  recipient_name: 'Nguyễn Văn A',
  phone: '0900000000',
  address_line: '12 Lê Lợi',
  ward: 'Phường Bến Thành',
  province: 'Thành phố Hồ Chí Minh',
  ...overrides,
});

const itemRow = (orderId: string, overrides: Row = {}): Row => ({
  order_id: orderId,
  product_id: randomUUID(),
  product_variant_id: randomUUID(),
  product_name: 'Áo thun nam',
  variant_name: 'Đen / M',
  sku: 'AT-DEN-M',
  image_path: 'images/fake-data/products/ao-thun-nam/01.jpg',
  unit_price: 150_000,
  quantity: 2,
  ...overrides,
});

const paymentRow = async (orderId: string, overrides: Row = {}): Promise<Row> => ({
  order_id: orderId,
  status_id: await statusId('payment', 'PENDING'),
  amount: 330_000,
  ...overrides,
});

const violates = (constraint: string) =>
  expect.objectContaining({ original: expect.objectContaining({ constraint }) });

beforeAll(async () => {
  sequelize.addHook('afterConnect', async (connection: unknown): Promise<void> => {
    await (connection as QueryableConnection).query(`SET search_path TO ${SCHEMA}`);
  });
  await sequelize.query(`CREATE SCHEMA ${SCHEMA}`);
  const sql = await readFile(BASELINE, 'utf8');
  await sequelize.query(sql.replace(/\blookup\b/g, LOOKUP));
});

afterAll(async () => {
  await sequelize.query(`DROP SCHEMA IF EXISTS ${SCHEMA}, ${LOOKUP} CASCADE`);
  await sequelize.close();
});

describe('lookup.statuses', () => {
  it('holds the order and payment statuses', async () => {
    const rows = await sequelize.query<{ type: string; name: string }>(
      `SELECT type, name FROM ${LOOKUP}.statuses`,
      { type: QueryTypes.SELECT }
    );
    const names = (type: string) =>
      rows
        .filter((row) => row.type === type)
        .map((row) => row.name)
        .sort();

    expect(names('order')).toEqual([
      'CANCELLED',
      'DELIVERED',
      'PAID',
      'PENDING',
      'REFUNDED',
      'SHIPPED',
    ]);
    expect(names('payment')).toEqual(['EXPIRED', 'FAILED', 'PENDING', 'SUCCEEDED']);
  });

  it('gives the statuses the same ids in every database', async () => {
    expect(await statusId('order', 'PENDING')).toBe('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a01');
    expect(await statusId('payment', 'PENDING')).toBe('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1b01');
  });

  it('rejects the same name twice within a type', async () => {
    await expect(insert(`${LOOKUP}.statuses`, { type: 'order', name: 'PAID' })).rejects.toEqual(
      violates('statuses_type_name_unique')
    );
  });
});

describe('carts', () => {
  it('allows one cart per user', async () => {
    await insert('carts', { user_id: 'auth0|one-cart' });

    await expect(insert('carts', { user_id: 'auth0|one-cart' })).rejects.toEqual(
      violates('carts_user_id_key')
    );
  });

  it('allows a variant once per cart, with a positive quantity', async () => {
    const cartId = await insert('carts', { user_id: 'auth0|items' });
    const item = { cart_id: cartId, product_variant_id: randomUUID(), quantity: 1 };
    await insert('cart_items', item);

    await expect(insert('cart_items', item)).rejects.toEqual(
      violates('cart_items_cart_id_product_variant_id_unique')
    );
    await expect(
      insert('cart_items', { ...item, product_variant_id: randomUUID(), quantity: 0 })
    ).rejects.toEqual(violates('cart_items_quantity_check'));
  });
});

describe('orders', () => {
  it('stores an order with its item, payment and status history', async () => {
    const orderId = await insert('orders', await orderRow());

    await insert('order_items', itemRow(orderId));
    await insert('payments', await paymentRow(orderId));
    await insert('order_status_history', {
      order_id: orderId,
      from_status_id: null,
      to_status_id: await statusId('order', 'PENDING'),
    });
  });

  it('rejects a repeated idempotency key for one user, but not for another', async () => {
    const key = randomUUID();
    await insert('orders', await orderRow({ idempotency_key: key }));

    await expect(insert('orders', await orderRow({ idempotency_key: key }))).rejects.toEqual(
      violates('orders_user_id_idempotency_key_unique')
    );
    await insert('orders', await orderRow({ idempotency_key: key, user_id: 'auth0|user-2' }));
  });

  it.each([
    ['a total that does not add up', { total: 1 }, 'orders_total_check'],
    ['a negative subtotal', { subtotal: -1, total: 29_999 }, 'orders_subtotal_check'],
    ['a negative shipping fee', { shipping_fee: -1, total: 299_999 }, 'orders_shipping_fee_check'],
    ['an unknown status', { status_id: randomUUID() }, 'orders_status_id_fkey'],
  ])('rejects %s', async (_label, overrides, constraint) => {
    await expect(insert('orders', await orderRow(overrides))).rejects.toEqual(violates(constraint));
  });

  it('rejects a repeated order number', async () => {
    await insert('orders', await orderRow({ order_number: 'NC-1' }));

    await expect(insert('orders', await orderRow({ order_number: 'NC-1' }))).rejects.toEqual(
      violates('orders_order_number_key')
    );
  });

  it('allows a variant once per order', async () => {
    const orderId = await insert('orders', await orderRow());
    const item = itemRow(orderId);
    await insert('order_items', item);

    await expect(insert('order_items', item)).rejects.toEqual(
      violates('order_items_order_id_product_variant_id_unique')
    );
  });

  it.each([
    ['a zero quantity', { quantity: 0 }, 'order_items_quantity_check'],
    ['a negative price', { unit_price: -1 }, 'order_items_unit_price_check'],
  ])('rejects an item with %s', async (_label, overrides, constraint) => {
    const orderId = await insert('orders', await orderRow());

    await expect(insert('order_items', itemRow(orderId, overrides))).rejects.toEqual(
      violates(constraint)
    );
  });
});

describe('Stripe records', () => {
  it('uses a checkout session for one payment only', async () => {
    const orderId = await insert('orders', await orderRow());
    const payment = await paymentRow(orderId, { stripe_checkout_session_id: 'cs_test_1' });
    await insert('payments', payment);

    await expect(insert('payments', payment)).rejects.toEqual(
      violates('payments_stripe_checkout_session_id_key')
    );
  });

  it('uses a payment intent for one payment only', async () => {
    const orderId = await insert('orders', await orderRow());
    const payment = await paymentRow(orderId, { stripe_payment_intent_id: 'pi_test_1' });
    await insert('payments', payment);

    await expect(insert('payments', payment)).rejects.toEqual(
      violates('payments_stripe_payment_intent_id_key')
    );
  });

  it('rejects a negative amount', async () => {
    const orderId = await insert('orders', await orderRow());

    await expect(insert('payments', await paymentRow(orderId, { amount: -1 }))).rejects.toEqual(
      violates('payments_amount_check')
    );
  });

  it('records an event once', async () => {
    const event = { event_id: 'evt_test_1', type: 'checkout.session.completed' };
    await insert('processed_stripe_events', event);

    await expect(insert('processed_stripe_events', event)).rejects.toEqual(
      violates('processed_stripe_events_pkey')
    );
  });
});
