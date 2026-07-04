# Student Result Management System

Full-stack app: teachers upload marks (form or Excel), students log in to view their own results.

- **Frontend:** React + Vite + Tailwind CSS (`/client`)
- **Backend:** Node.js + Express + MongoDB (Mongoose) (`/server`)
- **Auth:** JWT (7-day expiry) + bcryptjs
- **Bulk upload:** multer (memory storage) + xlsx

## Local development

**Server**
```
cd server
npm install
npm run dev        # nodemon, http://localhost:5000
```
Requires `MONGO_URI` in `server/.env` pointing at a running MongoDB (local or Atlas). On first boot it auto-creates a teacher account: `userId: T001`, `password: teacher123`.

**Client**
```
cd client
npm install
npm run dev         # http://localhost:5173
```
`client/.env` sets `VITE_API_URL=http://localhost:5000/api` for local dev.

## Excel templates

**Students bulk upload** — columns: `userId`, `password`, `name`, `class`

**Marks bulk upload** — columns: `studentUserId`, `subject`, `marks`, `totalMarks`, `examName`

Rows with missing fields, unknown students, or duplicate `userId`s are skipped and reported back in the response — the rest of the file still gets inserted.

## Deployment (free, 24/7)

See the deployment guide provided alongside this project (MongoDB Atlas + Koyeb + Vercel).
