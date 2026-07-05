
# Deploy Guide — Student Result Management System

Target: zero-cost, 24/7 uptime, handles 1000+ concurrent logins on result day. Total setup time ~30 minutes.

## 1. PlanetScale (MySQL database)

1. Sign up at planetscale.com and create a new database, e.g. `student_result_db`.
2. Go to the database dashboard → **Connect** → select "General" / Python.
3. Copy the connection credentials: host, username, password.
4. PlanetScale requires TLS; the app's connection string already sets `ssl_verify_cert=false` for simplicity — for stricter security you can supply a CA bundle instead.
5. No manual schema creation needed — `db.create_all()` runs automatically on first boot and creates the `user` and `marks` tables with their indexes.

## 2. Push to GitHub

```bash
cd student-result-app
git init            # if not already a repo
git add .
git commit -m "Student result management system"
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## 3. Koyeb (backend — Flask + Gunicorn, never sleeps, free tier)

1. Sign up at koyeb.com → **Create Service** → **GitHub** → select your repo.
2. **Root directory**: `server-flask`
3. **Build command**: `pip install -r requirements.txt`
4. **Run command**: leave blank — Koyeb auto-detects the `Procfile`, or set explicitly:
   ```
   gunicorn wsgi:application --workers 4 --timeout 120 --preload --max-requests 1000 --max-requests-jitter 50 --bind 0.0.0.0:$PORT
   ```
5. Instance size: Free / Nano (256MB RAM) is sufficient with 4 sync workers.
6. **Environment variables** (Settings → Environment variables):| Key                | Value                                              |
   | ------------------ | -------------------------------------------------- |
   | `JWT_SECRET`     | a long random string (`openssl rand -hex 32`)    |
   | `CLIENT_URL`     | `https://your-app.vercel.app` (set after step 4) |
   | `MYSQL_HOST`     | from PlanetScale                                   |
   | `MYSQL_USER`     | from PlanetScale                                   |
   | `MYSQL_PASSWORD` | from PlanetScale                                   |
   | `MYSQL_DB`       | `student_result_db`                              |
7. Deploy. Note the public URL, e.g. `https://your-app.koyeb.app`.
8. Verify: `curl https://your-app.koyeb.app/api/health` should return `{"status":"ok",...}`.

## 4. Vercel (frontend — React + Vite, 100GB bandwidth free)

1. Sign up at vercel.com → **Add New Project** → import the same GitHub repo.
2. **Root directory**: `client`
3. Framework preset: Vite (auto-detected).
4. **Environment variable**:| Key              | Value                              |
   | ---------------- | ---------------------------------- |
   | `VITE_API_URL` | `https://your-app.koyeb.app/api` |
5. Deploy. Note the public URL, e.g. `https://your-app.vercel.app`.
6. Go back to Koyeb and update `CLIENT_URL` to this exact Vercel URL, then redeploy the backend so CORS allows it.

## 5. Test end-to-end

1. Visit the Vercel URL, log in as `T001` / `teacher123`.
2. Add a student, add marks, try bulk upload with a sample `.xlsx`.
3. Log out, log in as a student (`1001` / `student123`), confirm marks show up and the PDF report card downloads.
4. Load-test the read path if desired (e.g. with `hey` or `k6`) against `GET /api/student/marks` and `GET /api/health` — these are the highest-traffic endpoints on result day.

## Notes on the 1000+ concurrent user design

- **Koyeb never sleeps** (unlike Render free tier), so there's no cold-start penalty on result day.
- **4 Gunicorn workers** + PlanetScale's connection pooling (pool_size=5, max_overflow=10 per worker) comfortably stays under PlanetScale's connection limits while serving concurrent requests.
- **Flask-Caching (SimpleCache)** caches the student's own marks response for 30 seconds and the teacher's student list for 5 minutes, cutting DB load during traffic spikes without needing Redis.
- **PDF and Excel generation run entirely in the browser** (jsPDF, xlsx) — zero additional server CPU regardless of how many students download report cards simultaneously.
- **Pagination is enforced server-side** (max 100 rows/request, default 20) so no single request can return an unbounded result set.
