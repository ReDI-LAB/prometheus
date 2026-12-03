#!/bin/bash
# Creates the least-privilege database roles and applies their grants.
#
# The PostgreSQL container runs this once, on the first start with an empty
# data volume, after the schema file (files in /docker-entrypoint-initdb.d run
# in alphabetical order). It can also be run again by hand to apply the grants
# to an existing database or to change the passwords:
#   docker compose exec db /docker-entrypoint-initdb.d/zz-roles.sh
#
# Roles:
#   prometheus_api    used by the API
#   prometheus_staff  used by staff in DBeaver/pgAdmin to correct data
set -euo pipefail

for name in API_DB_PASSWORD STAFF_DB_PASSWORD; do
    value="${!name:-}"
    if [[ -z "$value" ]]; then
        echo "zz-roles.sh: $name is not set" >&2
        exit 1
    fi
    # The API password is part of a database URL; the same rule keeps both simple.
    if [[ ! "$value" =~ ^[A-Za-z0-9_-]+$ ]]; then
        echo "zz-roles.sh: $name may contain only letters, digits, - and _" >&2
        exit 1
    fi
done

grants_file="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/zz-grants.sql.tpl"

# Passwords reach SQL only as psql variables, quoted by format('%L').
psql -v ON_ERROR_STOP=1 --no-psqlrc --quiet \
    --username "${POSTGRES_USER:-postgres}" --dbname "${POSTGRES_DB:-prometheus_redi}" \
    -v api_password="$API_DB_PASSWORD" \
    -v staff_password="$STAFF_DB_PASSWORD" \
    -v grants_file="$grants_file" <<'SQL'
BEGIN;

DO $check$
BEGIN
    IF to_regclass('public.members') IS NULL THEN
        RAISE EXCEPTION 'The V4 schema is not installed; place prometheus_redi_schema_V4.sql in db/init/.';
    END IF;
END $check$;

-- Create each role, or reset its attributes and password when it already exists.
SELECT format('%s ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD %L',
              CASE WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r.name) THEN 'ALTER' ELSE 'CREATE' END,
              r.name, r.password)
FROM (VALUES ('prometheus_api', :'api_password'),
             ('prometheus_staff', :'staff_password')) AS r(name, password)
\gexec

\i :grants_file

COMMIT;
SQL

echo "zz-roles.sh: roles prometheus_api and prometheus_staff are ready"
