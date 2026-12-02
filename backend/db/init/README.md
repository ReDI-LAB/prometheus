# Database initialization

Place the schema file `prometheus_redi_schema_V4.sql` in this folder before the first `docker compose up`. It is not part of this repository; from `backend/`:

```sh
git fetch origin
git show origin/data_architecture:data_architecture/prometheus_redi_schema_V4.sql > db/init/prometheus_redi_schema_V4.sql
```

The PostgreSQL container runs the files in this folder in alphabetical order, and only when its data volume is empty, that is on the very first start:

1. `prometheus_redi_schema_V4.sql` installs the schema.
2. `zz-roles.sh` creates the roles `prometheus_api` and `prometheus_staff` with the passwords from `API_DB_PASSWORD` and `STAFF_DB_PASSWORD`, and applies the grants in `zz-grants.sql.tpl`. The container does not run the `.tpl` file on its own.

Later starts keep the existing data and run nothing in this folder again. To reinstall from scratch, which deletes all data in the database:

```sh
docker compose down -v
docker compose up -d --build
```

If the schema installation fails, fix the cause and reinstall with `docker compose down -v`, because a later start would not run the installer again. If only the roles step failed, or to apply changed passwords or grants to an existing database, run the roles script again; it is safe to repeat:

```sh
docker compose exec db /docker-entrypoint-initdb.d/zz-roles.sh
```

`.sql` files in this folder are ignored by git.
