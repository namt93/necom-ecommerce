CREATE SCHEMA lookup;

CREATE TYPE lookup.enum_statuses_type AS ENUM ('order', 'payment');

CREATE TABLE lookup.statuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  type lookup.enum_statuses_type NOT NULL,
  CONSTRAINT statuses_type_name_unique UNIQUE (type, name)
);

INSERT INTO lookup.statuses (id, name, description, type) VALUES
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a01', 'PENDING', 'Order created, waiting for payment', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a02', 'PAID', 'Payment confirmed by the Stripe webhook', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a03', 'SHIPPED', 'Handed to the carrier', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a04', 'DELIVERED', 'Received by the customer', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a05', 'CANCELLED', 'Cancelled, or the payment expired', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1a06', 'REFUNDED', 'Payment returned to the customer', 'order'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1b01', 'PENDING', 'Checkout session open', 'payment'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1b02', 'SUCCEEDED', 'Stripe confirmed the payment', 'payment'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1b03', 'FAILED', 'Stripe rejected the payment', 'payment'),
  ('5b0c1a52-3f0e-4a55-9a53-0d6f0b8f1b04', 'EXPIRED', 'Checkout session expired unpaid', 'payment');

CREATE TABLE carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar(255) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
  product_variant_id uuid NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cart_items_cart_id_product_variant_id_unique UNIQUE (cart_id, product_variant_id)
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number varchar(20) NOT NULL UNIQUE,
  user_id varchar(255) NOT NULL,
  idempotency_key uuid NOT NULL,
  status_id uuid NOT NULL REFERENCES lookup.statuses (id),
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  shipping_fee integer NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total integer NOT NULL,
  recipient_name varchar(255) NOT NULL,
  phone varchar(20) NOT NULL,
  address_line varchar(255) NOT NULL,
  ward varchar(100) NOT NULL,
  province varchar(100) NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_user_id_idempotency_key_unique UNIQUE (user_id, idempotency_key),
  CONSTRAINT orders_total_check CHECK (total = subtotal + shipping_fee)
);

CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id uuid NOT NULL,
  product_variant_id uuid NOT NULL,
  product_name varchar(255) NOT NULL,
  variant_name varchar(255) NOT NULL,
  sku varchar(64) NOT NULL,
  image_path text,
  unit_price integer NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_items_order_id_product_variant_id_unique UNIQUE (order_id, product_variant_id)
);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders (id),
  status_id uuid NOT NULL REFERENCES lookup.statuses (id),
  amount integer NOT NULL CHECK (amount >= 0),
  stripe_checkout_session_id varchar(255) UNIQUE,
  stripe_payment_intent_id varchar(255) UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE processed_stripe_events (
  event_id varchar(255) PRIMARY KEY,
  type varchar(100) NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  from_status_id uuid REFERENCES lookup.statuses (id),
  to_status_id uuid NOT NULL REFERENCES lookup.statuses (id),
  changed_by varchar(255),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX orders_user_id_created_at_id_idx ON orders (user_id, created_at, id);
CREATE INDEX orders_status_id_idx ON orders (status_id);
CREATE INDEX payments_order_id_idx ON payments (order_id);
CREATE INDEX payments_status_id_idx ON payments (status_id);
CREATE INDEX order_status_history_order_id_created_at_idx ON order_status_history (order_id, created_at);
CREATE INDEX order_status_history_from_status_id_idx ON order_status_history (from_status_id);
CREATE INDEX order_status_history_to_status_id_idx ON order_status_history (to_status_id);
