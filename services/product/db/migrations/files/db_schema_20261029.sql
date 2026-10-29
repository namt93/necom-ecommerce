CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  slug varchar(255) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories (id),
  name varchar(255) NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  sku varchar(64) NOT NULL UNIQUE,
  name varchar(255) NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  sale_price integer,
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_variants_sale_price_check
    CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price < price))
);

CREATE TABLE product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  path text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE option_types (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(100) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE option_values (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  option_type_id integer NOT NULL REFERENCES option_types (id),
  value varchar(100) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (option_type_id, value),
  UNIQUE (option_type_id, id)
);

CREATE TABLE variant_option_values (
  product_variant_id uuid NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
  option_type_id integer NOT NULL,
  option_value_id integer NOT NULL,
  PRIMARY KEY (product_variant_id, option_type_id),
  FOREIGN KEY (option_type_id, option_value_id) REFERENCES option_values (option_type_id, id)
);

CREATE INDEX products_category_id_idx ON products (category_id);
CREATE INDEX products_is_active_idx ON products (is_active);
CREATE INDEX product_variants_product_id_idx ON product_variants (product_id);
CREATE INDEX product_images_product_id_idx ON product_images (product_id);
CREATE INDEX variant_option_values_option_value_idx ON variant_option_values (option_type_id, option_value_id);
