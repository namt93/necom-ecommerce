#!/bin/sh
set -eu

create_service_database() {
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
    -v db="$1" -v role="$2" -v password="$3" <<'SQL'
CREATE ROLE :"role" LOGIN PASSWORD :'password';
CREATE DATABASE :"db" OWNER :"role";
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
SQL
}

create_service_database user_db "$USER_DB_USERNAME" "$USER_DB_PASSWORD"
create_service_database product_db "$PRODUCT_DB_USERNAME" "$PRODUCT_DB_PASSWORD"
create_service_database order_db "$ORDER_DB_USERNAME" "$ORDER_DB_PASSWORD"
