CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id varchar(255) NOT NULL UNIQUE,
  role varchar(20) NOT NULL DEFAULT 'customer',
  email varchar(255) NOT NULL,
  display_name varchar(255),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_role_check
    CHECK (role IN ('customer', 'admin'))
);
