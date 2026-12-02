# Database initialization

Place the schema file `prometheus_redi_schema_V4.sql` in this folder before the first `docker compose up`. It is not part of this repository; from `backend/`:

```sh
git fetch origin
git show origin/data_architecture:data_architecture/prometheus_redi_schema_V4.sql > db/init/prometheus_redi_schema_V4.sql
```

The PostgreSQL container runs the `.sql` files in this folder only when its data volume is empty, that is on the very first start. Later starts keep the existing data and do not run the installer again. To reinstall from scratch, which deletes all data in the database:

```sh
docker compose down -v
docker compose up -d --build
```

If the installation fails, fix the cause and reinstall with `docker compose down -v`, because a later start would not run the installer again. `.sql` files in this folder are ignored by git.
