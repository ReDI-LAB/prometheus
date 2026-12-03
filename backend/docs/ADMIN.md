# Administrator guide

This guide is for the person who installed Prometheus and keeps it running: the administrator. It covers backups, the monthly tables, passwords and updates.

Run every command in this guide in a terminal, in the `backend` folder of the Prometheus files (see [INSTALL.md](INSTALL.md)). On Windows, use "Command Prompt" (cmd), not PowerShell: PowerShell handles the `<` and `>` signs in these commands differently.

## The three database logins

| Login | Password in `.env` | Who uses it | What it can do |
|---|---|---|---|
| `postgres` (owner) | `POSTGRES_PASSWORD` | the administrator, for the tasks in this guide | everything |
| `prometheus_api` | `API_DB_PASSWORD` | the Prometheus app, automatically | read the lists, clubhouses, staff and members; add members, visits, phone calls and emergency contacts. It cannot change or delete anything. |
| `prometheus_staff` | `STAFF_DB_PASSWORD` | staff, in DBeaver or pgAdmin (see [STAFF-GUIDE.md](STAFF-GUIDE.md)) | read the lists, clubhouses and staff; read, add, change and delete members, visits, phone calls and emergency contacts. It cannot see the archive of deleted rows or the cash tables. |

All staff share the one `prometheus_staff` login. Give its password only to staff who need it.

## Run SQL as the owner

Some tasks below need SQL (database commands) as the owner. Open an owner session:

```sh
docker compose exec db psql -U postgres -d prometheus_redi
```

You now see a prompt `prometheus_redi=#`. Paste the SQL block and press Enter. To leave, type `\q` and press Enter.

## Backups

A backup is one file with all data. Make one at least once a week, and always before an update.

### Make a backup

```sh
docker compose exec -T db pg_dump -U postgres prometheus_redi > backup.sql
```

This writes `backup.sql` into the `backend` folder. Then:

1. Rename it with the date, for example `backup-2026-12-01.sql`.
2. Copy it to a safe place outside this computer, for example an encrypted USB stick.
3. Check that the file is not empty: it should be at least several hundred kilobytes.

> **Warning: personal data**
>
> A backup contains every member's personal data. Store it like a paper file with personal data: locked away, and never in email, chat or git.

### Test a backup

A backup you have never restored may not work. Test it now and then on a separate, temporary copy of the database. The test copy runs next to the real one and does not touch it.

1. Start a temporary database with its own name (`prometheus-restore-test`) and its own port (`5441`).

   Mac:

   ```sh
   DB_PORT=5441 docker compose -p prometheus-restore-test up -d db
   ```

   Windows (Command Prompt, two commands):

   ```bat
   set DB_PORT=5441
   docker compose -p prometheus-restore-test up -d db
   ```

2. Wait one minute, until the installation is done. Then follow "Restore a backup" below, steps 2 to 4, but write `-p prometheus-restore-test` after `docker compose` in every command, for example:

   ```sh
   docker compose -p prometheus-restore-test exec -T db psql -U postgres -d prometheus_redi -v ON_ERROR_STOP=1 < backup.sql
   ```

3. Check that your data is there, for example the number of members:

   ```sh
   docker compose -p prometheus-restore-test exec db psql -U postgres -d prometheus_redi -c "SELECT count(*) FROM public.members;"
   ```

4. Delete the temporary database:

   ```sh
   docker compose -p prometheus-restore-test down -v
   ```

> **Careful: this can delete your real data**
>
> In step 4, double-check that `-p prometheus-restore-test` is in the command. `docker compose down -v` **without** it deletes your **real** database.

### Restore a backup

This replaces **all** current data with the data in the backup. Everything entered after the backup was made is lost.

1. Stop the app, so nobody writes data while you restore:

   ```sh
   docker compose stop api
   ```

2. Delete the current database and create an empty one. The name must be exactly `prometheus_redi`.

   ```sh
   docker compose exec db psql -U postgres -d postgres -c "DROP DATABASE prometheus_redi WITH (FORCE);"
   docker compose exec db psql -U postgres -d postgres -c "CREATE DATABASE prometheus_redi;"
   ```

3. Load the backup. Replace `backup.sql` with the name of your backup file.

   ```sh
   docker compose exec -T db psql -U postgres -d prometheus_redi -v ON_ERROR_STOP=1 < backup.sql
   ```

   This prints many lines. The last line must not start with `ERROR`.

4. Give the app and staff logins their access again:

   ```sh
   docker compose exec db /docker-entrypoint-initdb.d/zz-roles.sh
   ```

   The last line must say `roles prometheus_api and prometheus_staff are ready`.

5. Start the app again:

   ```sh
   docker compose start api
   ```

6. Open <http://localhost:8000/api/v1/db-health> (use your `API_PORT` if it is not `8000`). It must show `{"status":"ok"}`.

## Monthly tables (partitions)

Visits, phone calls and cash entries are stored in one table per month. These monthly tables are called *partitions*. The installation creates them from 10 years before the installation date to 2 years after it.

When the last month is reached, the app can no longer save visits or phone calls for later dates. It then shows the error `No database partition exists for this date; contact the database administrator` (HTTP status 503). Add more months **before** that happens: put a reminder in your calendar once a year.

### Check which months exist

In an owner session:

```sql
SELECT parent.relname AS table_name,
       count(*) AS months,
       min(right(child.relname, 7)) AS first_month,
       max(right(child.relname, 7)) AS last_month
FROM pg_inherits
JOIN pg_class AS parent ON parent.oid = pg_inherits.inhparent
JOIN pg_class AS child ON child.oid = pg_inherits.inhrelid
WHERE parent.relname IN ('attendance', 'phone_calls', 'member_cash_transactions',
                         'clubhouse_cash_transactions', 'cashflow')
GROUP BY parent.relname
ORDER BY parent.relname;
```

`last_month` shows the last month that exists, for example `2028_12`. All five tables should show the same months.

### Add months

In an owner session. Replace the two dates: the first month to add, and the last. For example `'2029-01-01'` and `'2030-12-31'` add all months of 2029 and 2030.

```sql
CALL public.ensure_monthly_partitions('REPLACE_FROM_DATE', 'REPLACE_THROUGH_DATE');
```

It answers `CALL`. It is safe to repeat: months that exist already are skipped. One call can add at most 30 years. Then check the months again with the query above.

## See who deleted what

Deleted rows are kept in archive tables. Only the owner can read them. For deleted visits:

```sql
SELECT a.deleted_at,
       s.first_name || ' ' || s.last_name AS deleted_by,
       a.deletion_reason,
       a.attendance_date,
       a.member_id
FROM public.attendance_deleted AS a
LEFT JOIN public.staff AS s ON s.staff_id = a.deleted_by
ORDER BY a.deleted_at DESC
LIMIT 50;
```

The other archive tables are `members_deleted`, `phone_calls_deleted`, `emergency_contacts_deleted` and `staff_deleted`; they have the same `deleted_at`, `deleted_by` and `deletion_reason` columns. An empty `deleted_by` means the staff member did not fill it in. `deleted_by` is the staff id that was typed in, not proof of who deleted the row, because all staff share one login.

## Add a staff member

Staff cannot change the staff list, so the administrator adds new staff. In an owner session, replace the `REPLACE_` values. `REPLACE_CLUBHOUSE_NAME` is the clubhouse name exactly as in the first-run file. For no email, write `NULL` without quotes.

```sql
INSERT INTO public.staff (clubhouse_id, first_name, last_name, role, email)
SELECT clubhouse_id, 'REPLACE_FIRST_NAME', 'REPLACE_LAST_NAME', 'REPLACE_ROLE', 'REPLACE_EMAIL'
FROM public.clubhouses
WHERE name = 'REPLACE_CLUBHOUSE_NAME'
RETURNING staff_code, first_name, last_name;
```

It must answer `INSERT 0 1` and show the new staff member. `INSERT 0 0` means the clubhouse name was not found.

## Change passwords

### App and staff passwords

1. In `.env`, change `API_DB_PASSWORD` and/or `STAFF_DB_PASSWORD`. Use only letters, digits, `-` and `_`.
2. Run these three commands. The first one makes the containers read the new `.env`; the second one changes the passwords in the database; the third one reconnects the app.

   ```sh
   docker compose up -d
   docker compose exec db /docker-entrypoint-initdb.d/zz-roles.sh
   docker compose restart api
   ```

3. Tell the staff the new staff password.

Between the first and the third command the app cannot reach the database. That is normal and takes a few seconds.

### Owner password

`POSTGRES_PASSWORD` in `.env` is used only at the very first installation. Changing it later in `.env` does **not** change the password. To change it:

```sh
docker compose exec db psql -U postgres -d prometheus_redi -c "\password postgres"
```

Type the new password twice (it is not shown). Then write the same new password into `POSTGRES_PASSWORD` in `.env`, so you can find it again. The owner commands in this guide do not ask for it, because they run inside the database container.

## Update Prometheus

1. Make a backup (see "Make a backup").
2. Get the new version and rebuild:

   ```sh
   git pull
   docker compose up -d --build
   ```

Your data stays: it lives in a Docker *volume*, a storage area that survives updates and restarts. Only `docker compose down -v` deletes it.

An update does not change the structure of an existing database. If a new version needs a database change, its notes will say so and how to do it.
