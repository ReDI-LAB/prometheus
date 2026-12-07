# Staff guide: correcting data with DBeaver or pgAdmin

This guide is for staff who fix mistakes in the Prometheus database by hand: a wrong postal code, a forgotten departure time, a phone call entered twice.

You work with SQL, the language the database understands. You do not need to learn it: every task below has a ready-made block to copy, and you only replace the values that start with `REPLACE_`.

## 1. Connect to the database

You need a database program on the computer where Prometheus runs. Use [DBeaver](https://dbeaver.io/) (free "Community" edition) or [pgAdmin](https://www.pgadmin.org/). Both are free.

Create a new PostgreSQL connection with these settings:

| Setting | Value |
|---|---|
| Host | `127.0.0.1` |
| Port | the `DB_PORT` value in the `.env` file (normally `5433`) |
| Database | `prometheus_redi` (in pgAdmin: "Maintenance database") |
| Username | `prometheus_staff` |
| Password | the `STAFF_DB_PASSWORD` value in the `.env` file |

Ask the person who installed Prometheus for the port and the password. The database only accepts connections from the same computer, so this works only there.

The tables are in the schema `public`. A *schema* is a folder of tables inside the database.

### Turn off auto-commit

*Auto-commit* means every change is saved the moment you run it, with no way back. Turn it off, so that nothing is saved until you say `COMMIT`:

- **DBeaver**: open the connection settings, go to "Connection settings" > "Initialization" and remove the tick at "Auto-commit". Or click the "Auto-commit" button in the toolbar so it shows "Manual commit".
- **pgAdmin**: in the Query Tool, open the small arrow next to the run button and remove the tick at "Auto commit?".

The menu names can differ slightly between versions of DBeaver and pgAdmin.

Even with auto-commit off, always start a change with `BEGIN;` and end it with `COMMIT;`, exactly as in the blocks below. Then you are safe in every program.

### Run one statement at a time

A *statement* is one command, ending with a semicolon `;`. Run the blocks below one statement at a time, so you can read the result before you go on:

- **DBeaver**: put the cursor in the statement and press `Ctrl+Enter`.
- **pgAdmin**: select the statement with the mouse and press `F5`.

## 2. The golden rules

> **Important rules**
>
> 1. **Never change** `member_code`, `is_member` or `is_active`. The database calculates them. `sector` comes from the postal code: to change a sector, change the postal code.
> 2. For `attendance` and `phone_calls`, **always** use the id **and** the date in `WHERE`. Example: `WHERE attendance_id = '...' AND attendance_date = '...'`.
> 3. **One change at a time.** One `BEGIN`, one change, one `COMMIT`.
> 4. **Check the row count before `COMMIT`.** After an `UPDATE` or `DELETE`, the program tells you how many rows changed (DBeaver: "Updated Rows", pgAdmin: "Query returned successfully ... N rows affected"). It must be the number you expect, usually 1. If it is not, run `ROLLBACK;` instead of `COMMIT;`.
> 5. Never write an `UPDATE` or `DELETE` without `WHERE`. It would change every row of the table.

## 3. Undo a change: ROLLBACK

The steps between `BEGIN;` and `COMMIT;` are called a *transaction*: they are saved only when you run `COMMIT;`. As long as you have not run `COMMIT;`, you can undo everything since `BEGIN;`:

```sql
ROLLBACK;
```

You also need `ROLLBACK;` after an error. After an error the database ignores every further statement ("current transaction is aborted") until you run `ROLLBACK;`. Then start again with `BEGIN;`.

After `COMMIT;` there is no undo. Correct the value with a new change instead.

## 4. Find things

### Find a member by name

Replace `REPLACE_LAST_NAME` with the last name, or a part of it. Upper and lower case do not matter.

```sql
SELECT member_id, member_code, first_name, last_name, date_of_birth,
       postal_code, sector, join_date, leave_date
FROM public.members_current
WHERE last_name ILIKE '%REPLACE_LAST_NAME%'
ORDER BY last_name, first_name;
```

Copy the `member_id` of the right person. It looks like `d57840c1-8bfc-4253-9f9f-6685be53c3a5`. You need it for every change.

### Find your own staff id

You need your staff id before you delete anything. Replace `REPLACE_YOUR_LAST_NAME` with your last name.

```sql
SELECT staff_id, staff_code, first_name, last_name, role
FROM public.staff
WHERE last_name ILIKE '%REPLACE_YOUR_LAST_NAME%';
```

Write your `staff_id` down; it does not change.

### Find the visits (attendance) of a member

Shows the last 20 visits. Copy `attendance_id` **and** `attendance_date` of the visit you want to change.

```sql
SELECT attendance_id, attendance_date, time_in, time_out, note
FROM public.attendance
WHERE member_id = 'REPLACE_MEMBER_ID'
ORDER BY attendance_date DESC, time_in DESC
LIMIT 20;
```

### Find the phone calls of a member

Shows the last 20 calls. Copy `call_id` **and** `call_date` of the call you want to change.

```sql
SELECT call_id, call_date, duration_minutes, topic_code, note
FROM public.phone_calls
WHERE person_type = 'member'
  AND person_id = 'REPLACE_MEMBER_ID'
ORDER BY call_date DESC
LIMIT 20;
```

The call topics and their numbers:

```sql
SELECT code, label
FROM public.call_topics
ORDER BY sort_order;
```

## 5. Correct data

In every block: replace the `REPLACE_` values, keep the single quotes `'...'`, and run the statements one by one.

Write dates as year-month-day, for example `2026-12-03` for 3 December 2026. Do not write `03.12.2026`: the database may read it as 12 March 2026 and save the wrong date.

### Correct a member's postal code

The new postal code must be in the list of known postal codes. Check it first; this must show one row:

```sql
SELECT postal_code, sector, city
FROM public.sectors
WHERE postal_code = 'REPLACE_NEW_POSTAL_CODE';
```

Then change it:

```sql
BEGIN;

UPDATE public.members
SET postal_code = 'REPLACE_NEW_POSTAL_CODE'
WHERE member_id = 'REPLACE_MEMBER_ID';
-- Check: 1 row updated. If not: ROLLBACK;

-- Look at the result. The sector follows the new postal code by itself.
SELECT member_code, first_name, last_name, postal_code, sector
FROM public.members_current
WHERE member_id = 'REPLACE_MEMBER_ID';

COMMIT;
```

Other member fields work the same way, for example `phone`, `email`, `street_address` or `city`: replace `postal_code` in the `SET` line with the field name.

### Record that a member has left

Set the leave date instead of deleting the member. Their history stays complete. The date has the form `YYYY-MM-DD`, for example `2026-12-03`; `03.12.2026` does not work. It cannot be before the join date.

```sql
BEGIN;

UPDATE public.members
SET leave_date = 'REPLACE_LEAVE_DATE'
WHERE member_id = 'REPLACE_MEMBER_ID';
-- Check: 1 row updated. If not: ROLLBACK;

COMMIT;
```

### Correct the departure time of a visit

Time in the form `HH:MM`, for example `16:30`. It cannot be before the arrival time (`time_in`).

```sql
BEGIN;

UPDATE public.attendance
SET time_out = 'REPLACE_TIME'
WHERE attendance_id = 'REPLACE_ATTENDANCE_ID'
  AND attendance_date = 'REPLACE_ATTENDANCE_DATE';
-- Check: 1 row updated. If not: ROLLBACK;

SELECT attendance_date, time_in, time_out, note
FROM public.attendance
WHERE attendance_id = 'REPLACE_ATTENDANCE_ID'
  AND attendance_date = 'REPLACE_ATTENDANCE_DATE';

COMMIT;
```

### Correct a phone call

Duration in whole minutes, more than 0. Remove a line from `SET` if that value is right already; keep a comma between the lines, but none after the last.

```sql
BEGIN;

UPDATE public.phone_calls
SET duration_minutes = 'REPLACE_MINUTES',
    topic_code = 'REPLACE_TOPIC_NUMBER',
    note = 'REPLACE_NOTE'
WHERE call_id = 'REPLACE_CALL_ID'
  AND call_date = 'REPLACE_CALL_DATE';
-- Check: 1 row updated. If not: ROLLBACK;

SELECT call_date, duration_minutes, topic_code, note
FROM public.phone_calls
WHERE call_id = 'REPLACE_CALL_ID'
  AND call_date = 'REPLACE_CALL_DATE';

COMMIT;
```

## 6. Delete data

Every deleted row is copied into an archive table automatically. The archive also stores **who** deleted it and **why**, but only if you say so first, in the same transaction, with two `set_config` lines.

> **Warning: always say who and why**
>
> **If you forget the two `set_config` lines, the delete still works, but the archive does not record who deleted the row or why.** Always run them first, after `BEGIN;` and before `DELETE`.
>
> The archive records the staff id you type in, not who really sat at the computer: all staff share the same database login. Use your own staff id and a true reason. The record is only as honest as the person who wrote it.

### Delete a visit (attendance)

`REPLACE_YOUR_STAFF_ID` is your id from "Find your own staff id". `REPLACE_REASON` is a short sentence, for example `entered twice`.

```sql
BEGIN;

-- 1. Who deletes and why. Both lines are needed.
SELECT set_config('prometheus.deleted_by', 'REPLACE_YOUR_STAFF_ID', true);
SELECT set_config('prometheus.deletion_reason', 'REPLACE_REASON', true);

-- 2. Check: this must show your staff id and your reason.
SELECT current_setting('prometheus.deleted_by') AS deleted_by,
       current_setting('prometheus.deletion_reason') AS deletion_reason;

-- STOP if deleted_by or deletion_reason is empty, or if you see an error
-- (for example "unrecognized configuration parameter"). Then run ROLLBACK;
-- and start again from BEGIN; with both set_config lines.

-- 3. Delete exactly one visit.
DELETE FROM public.attendance
WHERE attendance_id = 'REPLACE_ATTENDANCE_ID'
  AND attendance_date = 'REPLACE_ATTENDANCE_DATE';
-- Check: 1 row deleted. If not: ROLLBACK;

COMMIT;
```

The two settings last only until `COMMIT` or `ROLLBACK`. For the next delete, run them again.

If the `DELETE` fails with "Deletion actor is not a live staff record", the staff id is wrong. Run `ROLLBACK;` and check your id.

### Delete a phone call

The same steps, with the call's id and date:

```sql
BEGIN;

SELECT set_config('prometheus.deleted_by', 'REPLACE_YOUR_STAFF_ID', true);
SELECT set_config('prometheus.deletion_reason', 'REPLACE_REASON', true);

SELECT current_setting('prometheus.deleted_by') AS deleted_by,
       current_setting('prometheus.deletion_reason') AS deletion_reason;

-- STOP if deleted_by or deletion_reason is empty, or if you see an error
-- (for example "unrecognized configuration parameter"). Then run ROLLBACK;
-- and start again from BEGIN; with both set_config lines.

DELETE FROM public.phone_calls
WHERE call_id = 'REPLACE_CALL_ID'
  AND call_date = 'REPLACE_CALL_DATE';
-- Check: 1 row deleted. If not: ROLLBACK;

COMMIT;
```

### Delete a member

Usually you do **not** delete a member: set a leave date instead (see "Record that a member has left"). Delete a member only if they were entered by mistake, for example twice.

What happens to the member's other data:

| Related data | What happens when you delete the member |
|---|---|
| Emergency contacts | Deleted together with the member, and archived with the same "who" and "why". |
| Visits (attendance) | The delete is **refused** while the member has visits. |
| Phone calls about the member | The delete is **refused** while such calls exist. |
| Cash transactions | The delete is **refused** while they exist. You cannot see these; ask the administrator. |

First check what the member still has:

```sql
SELECT
    (SELECT count(*) FROM public.attendance
     WHERE member_id = 'REPLACE_MEMBER_ID') AS visits,
    (SELECT count(*) FROM public.phone_calls
     WHERE person_type = 'member' AND person_id = 'REPLACE_MEMBER_ID') AS phone_calls,
    (SELECT count(*) FROM public.emergency_contacts
     WHERE member_id = 'REPLACE_MEMBER_ID') AS emergency_contacts;
```

If `visits` or `phone_calls` is more than 0, stop: the member has real history, so set a leave date instead. If the visits belong to a duplicate entry, delete them one by one first (see "Delete a visit").

Then delete the member:

```sql
BEGIN;

SELECT set_config('prometheus.deleted_by', 'REPLACE_YOUR_STAFF_ID', true);
SELECT set_config('prometheus.deletion_reason', 'REPLACE_REASON', true);

SELECT current_setting('prometheus.deleted_by') AS deleted_by,
       current_setting('prometheus.deletion_reason') AS deletion_reason;

-- STOP if deleted_by or deletion_reason is empty, or if you see an error
-- (for example "unrecognized configuration parameter"). Then run ROLLBACK;
-- and start again from BEGIN; with both set_config lines.

DELETE FROM public.members
WHERE member_id = 'REPLACE_MEMBER_ID';
-- Check: 1 row deleted. If not: ROLLBACK;

COMMIT;
```

If the `DELETE` fails with a message like `violates foreign key constraint ... on table "attendance"`, the member still has visits, calls or cash transactions. It means other data still points to this member. Run `ROLLBACK;`.

## 7. What you cannot change

The staff login can read but not change:

- the lists of choices: salutations, genders, countries, relationships, caller types, call topics and postal codes (sectors),
- the clubhouses,
- the staff list.

It cannot see the archive of deleted rows or the cash tables at all.

For a change there, for example a new staff member, a new postal code, or to see who deleted something, ask the Prometheus administrator: the person who installed Prometheus and has the owner password.
