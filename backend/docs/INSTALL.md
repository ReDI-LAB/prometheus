# Installing Prometheus on your computer

This guide installs Prometheus on one Windows or Mac computer. You do not need to know programming. Follow the steps in order; each one takes a few minutes.

Prometheus runs in **Docker**: a free program that runs ready-made software packages, called *containers*, on your computer. Prometheus uses two containers: the database, which stores all data, and the app, which the Prometheus screens talk to.

## What you need

- A Windows 10 or 11 computer (64-bit), or a Mac, with at least 8 GB of memory and 10 GB of free disk space.
- An administrator account on that computer, to install Docker.
- The database schema file `prometheus_redi_schema_V4.sql`. The *schema* is the blueprint of the database: its tables and rules. Ask the Prometheus project team for it.

## Step 1: Install Docker Desktop

1. Go to <https://www.docker.com/products/docker-desktop/> and download Docker Desktop for your computer. On a Mac, choose "Apple Silicon" or "Intel": click the Apple menu > "About This Mac"; "Chip: Apple M..." means Apple Silicon.
2. Open the downloaded file and follow the installer. On Windows, keep the option "Use WSL 2" ticked. Windows may ask you to restart the computer.
3. Start Docker Desktop. Accept the terms. You can skip the sign-in.
4. Wait until Docker Desktop shows "Engine running" at the bottom left.
5. Recommended: in Docker Desktop, open Settings > General and tick "Start Docker Desktop when you sign in". Then Prometheus starts by itself after the computer starts.

## Step 2: Open a terminal

A *terminal* is a window where you type commands. Every command in this guide is typed (or pasted) into it, followed by Enter.

- **Windows**: click Start, type `cmd`, and open "Command Prompt". Use Command Prompt, **not** PowerShell: some commands below do not work in PowerShell.
- **Mac**: open Finder > Applications > Utilities > Terminal.

Check that Docker works:

```sh
docker compose version
```

It answers with a version number, for example `Docker Compose version v2.40.0`. If it says "not recognized" or "command not found", restart the computer and try again.

## Step 3: Get the Prometheus files

Choose one way.

**With git** (recommended; makes updates easy). Git is a program for downloading and updating code. On a Mac, the first `git` command offers to install it. On Windows, install it from <https://git-scm.com/download/win> with the default options. Then:

```sh
git clone https://github.com/ReDI-LAB/prometheus.git
```

This creates a folder `prometheus` in the current folder (on Windows usually `C:\Users\<your name>`, on a Mac your home folder).

**Without git**: open <https://github.com/ReDI-LAB/prometheus>, click the green "Code" button > "Download ZIP", and unzip the file.

Now go into the `backend` folder in the terminal. Type `cd` and a space, drag the `backend` folder from Explorer or Finder into the terminal window, and press Enter. All further commands run in this folder.

## Step 4: Put the schema file in place

Copy `prometheus_redi_schema_V4.sql` into the folder `backend/db/init/`. The file name must stay exactly `prometheus_redi_schema_V4.sql`.

That folder now contains the schema file, `README.md`, `zz-grants.sql.tpl` and `zz-roles.sh`.

## Step 5: Create the settings file `.env`

The file `.env` holds the settings and passwords. Create it from the example:

Windows:

```bat
copy .env.example .env
notepad .env
```

Mac:

```sh
cp .env.example .env
open -e .env
```

In the editor, change these three lines:

```
POSTGRES_PASSWORD=change-me
API_DB_PASSWORD=change-me-api
STAFF_DB_PASSWORD=change-me-staff
```

Replace each `change-me...` with a new password:

- Use only letters, digits, `-` and `_`. No spaces, no other characters.
- Make each one long, at least 20 characters, and use three different passwords.
- Write them down in a safe place, for example a password manager. `POSTGRES_PASSWORD` is the *owner* password: it can do everything. `STAFF_DB_PASSWORD` is the one staff use (see [STAFF-GUIDE.md](STAFF-GUIDE.md)).

Leave the other lines as they are. Save the file and close the editor.

> **Note**
>
> The file must be called exactly `.env`, not `.env.txt`. Opening it with the commands above avoids this. Never share this file or put it on the internet.

## Step 6: Start Prometheus

```sh
docker compose up -d --build
```

The first start takes several minutes: Docker downloads the database, builds the app and installs the schema. When the command is done, check the status:

```sh
docker compose ps
```

Both lines, `db` and `api`, must show `Up`, and `db` must show `(healthy)`. If `db` shows `(health: starting)`, wait a minute and run the command again.

Check that the installation went through:

```sh
docker compose logs db
```

Near the end you must see `zz-roles.sh: roles prometheus_api and prometheus_staff are ready`. If not, see "Troubleshooting" below.

## Step 7: Add your clubhouse and staff (only once)

The database is empty. Add your clubhouse and the first staff members with the first-run file.

1. Copy the example file and open it:

   Windows:

   ```bat
   copy db\bootstrap\first-run.sql.example db\bootstrap\first-run.sql
   notepad db\bootstrap\first-run.sql
   ```

   Mac:

   ```sh
   cp db/bootstrap/first-run.sql.example db/bootstrap/first-run.sql
   open -e db/bootstrap/first-run.sql
   ```

2. Replace every value that starts with `REPLACE_` with your real data: the clubhouse name and address, and the names, roles and emails of the staff. Keep the single quotes `'...'` around each value. The comments in the file (lines starting with `--`) explain each value. Save and close.

3. Load the file into the database:

   Windows:

   ```bat
   docker compose exec -T db psql -U postgres -d prometheus_redi < db\bootstrap\first-run.sql
   ```

   Mac:

   ```sh
   docker compose exec -T db psql -U postgres -d prometheus_redi < db/bootstrap/first-run.sql
   ```

   At the end it shows your clubhouse and your staff, each with a `staff_code`. If it says `Replace every REPLACE_ value in first-run.sql first. Nothing was saved.`, a `REPLACE_` value is still in the file: fix it and run the command again.

Run this step only once. Add staff later as described in [ADMIN.md](ADMIN.md). The file `first-run.sql` contains real names; it is never uploaded by git. You can delete it now.

## Step 8: Check that everything works

Open these addresses in your web browser. If you changed `API_PORT` in `.env`, use that number instead of `8000`.

| Address | You should see |
|---|---|
| <http://localhost:8000/api/v1/health> | `{"status":"ok"}` (the app is running) |
| <http://localhost:8000/api/v1/db-health> | `{"status":"ok"}` (the app can reach the database) |
| <http://localhost:8000/api/v1/clubhouses> | your clubhouse |
| <http://localhost:8000/api/v1/staff> | your staff members |

Prometheus is installed. Next:

- Staff who correct data by hand: [STAFF-GUIDE.md](STAFF-GUIDE.md).
- Backups, passwords and updates: [ADMIN.md](ADMIN.md). Set up backups now.

## Stopping and starting

Run these in the terminal, in the `backend` folder.

Stop Prometheus (the data is kept):

```sh
docker compose stop
```

Start it again:

```sh
docker compose start
```

If Docker Desktop starts when you sign in (step 1), Prometheus starts by itself, unless you stopped it with `docker compose stop`.

## Starting over (deletes all data)

> **Careful: this deletes all data**
>
> The next command **deletes the whole database: all members, visits and phone calls, for ever.** Make a backup first (see [ADMIN.md](ADMIN.md)) if there is anything you want to keep.

```sh
docker compose down -v
```

Then install again from step 6 (`docker compose up -d --build`) and step 7.

## Troubleshooting

| What you see | What it means | What to do |
|---|---|---|
| `required variable POSTGRES_PASSWORD is missing a value: Set POSTGRES_PASSWORD in .env` (or the same for `API_DB_PASSWORD` or `STAFF_DB_PASSWORD`) | Docker cannot find the `.env` file or that line in it. | Check that you are in the `backend` folder, that the file is called `.env` and not `.env.txt`, and that the line has a value after `=`. See step 5. |
| `address already in use` or `ports are not available` | Another program already uses port `5433` or `8000`. | In `.env`, change `DB_PORT` (for example to `5435`) or `API_PORT` (for example to `8001`). Then run `docker compose up -d` again. |
| `Cannot connect to the Docker daemon` or `error during connect` | Docker Desktop is not running. | Start Docker Desktop, wait for "Engine running", and run the command again. |
| In `docker compose logs db`: `The V4 schema is not installed`. The database stays empty and `db-health` does not show `ok`. | The schema file was not in `db/init/` at the first start. | Put the file in place (step 4). Then start over: `docker compose down -v` and `docker compose up -d --build`. Nothing is lost: the database is still empty. |
| `db-health` does not show `ok`, and `docker compose logs api` shows `password authentication failed for user "prometheus_api"` | The app's database login is missing or has another password, for example after a failed first start or after a password change. | Run the three commands below this table. |
| In `docker compose logs db`: `zz-roles.sh: cannot execute: required file not found` or `$'\r': command not found` | The file `zz-roles.sh` has Windows line endings. | Get the files again with `git clone` (step 3); the repository keeps the right line endings. Then start over with `docker compose down -v`. |

Repair the app and staff logins (safe to repeat; your data stays):

```sh
docker compose up -d
docker compose exec db /docker-entrypoint-initdb.d/zz-roles.sh
docker compose restart api
```

The second command must end with `zz-roles.sh: roles prometheus_api and prometheus_staff are ready`. If it says `API_DB_PASSWORD may contain only letters, digits, - and _` (or the same for `STAFF_DB_PASSWORD`), fix that password in `.env` and run the three commands again.
