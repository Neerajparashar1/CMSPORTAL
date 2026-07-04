# Deploying to PythonAnywhere (free tier)

This backend replaces the Node/Express + MongoDB server for deployment on
PythonAnywhere, whose free tier only allows outbound HTTP/HTTPS (MongoDB
Atlas's wire protocol is blocked there). It uses PythonAnywhere's own
included free MySQL database instead. The React frontend in `client/` needs
no code changes beyond updating `VITE_API_URL`.

## 1. Get the code onto PythonAnywhere

Either:
- `git clone <your-repo-url>` into `/home/<username>/student-result-app` via a
  PythonAnywhere Bash console (if you've pushed this project to GitHub), or
- Zip the `server-flask/` folder locally, upload it via the **Files** tab,
  then `unzip file.zip` in a Bash console.

## 2. Create a virtualenv and install dependencies

In a PythonAnywhere Bash console:

```bash
mkvirtualenv --python=/usr/bin/python3.10 student-result-venv
cd ~/student-result-app/server-flask
pip install -r requirements.txt
```

## 3. Create the MySQL database

Go to the **Databases** tab:
- Set a MySQL password (first time only).
- Note the host, shown as `<username>.mysql.pythonanywhere-services.com`.
- Create a database, e.g. `<username>$studentresults`.

## 4. Configure environment variables

Create `server-flask/.env` on the server (`nano .env`; it's gitignored so it
won't be committed):

```
JWT_SECRET=<a long random string>
CLIENT_URL=<your deployed frontend origin, e.g. https://your-frontend.vercel.app>
PORT=5000
MYSQL_HOST=<username>.mysql.pythonanywhere-services.com
MYSQL_USER=<username>
MYSQL_PASSWORD=<the MySQL password set in step 3>
MYSQL_DB=<username>$studentresults
```

## 5. Create the web app

**Web** tab → **Add a new web app** → **Manual configuration** (pick the
matching Python version, e.g. 3.10). Then set:

- **Working directory**: `/home/<username>/student-result-app/server-flask`
- **Virtualenv**: `/home/<username>/.virtualenvs/student-result-venv`
- **WSGI configuration file**: replace the boilerplate contents with:

```python
import sys
import os

project_home = "/home/<username>/student-result-app/server-flask"
if project_home not in sys.path:
    sys.path.insert(0, project_home)

from dotenv import load_dotenv
load_dotenv(os.path.join(project_home, ".env"))

from app import create_app
application = create_app()
```

The variable must be named `application` — that's PythonAnywhere's loader
convention.

## 6. Reload

Click the green **Reload** button on the Web tab after every code or config
change.

## 7. Verify tables and seed data

The first request to the app creates tables (`db.create_all()`) and seeds the
`T001` / `teacher123` teacher account automatically — same as the Node
version's startup behavior. Confirm via the Databases tab's MySQL console:

```sql
SHOW TABLES;
SELECT * FROM user;
```

## 8. Point the frontend at the new backend

Update the frontend's `VITE_API_URL` to:

```
https://<username>.pythonanywhere.com/api
```

Rebuild/redeploy the frontend (Vercel or wherever it's hosted). No frontend
code changes are needed.

## 9. Operational note

Free PythonAnywhere accounts are disabled after ~3 months of **dashboard**
inactivity (unrelated to actual traffic) — log in and click the
reload/"extend" prompt periodically to keep the account active. This is a
PythonAnywhere account-level quirk, not something to code around.

Free-tier web apps do **not** consume the daily CPU-seconds quota (that only
applies to consoles, scheduled tasks, and always-on tasks), so the web app
itself serves requests continuously without a cold-start/sleep model.
