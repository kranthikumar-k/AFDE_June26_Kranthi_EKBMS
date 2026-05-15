# EKBMS — Complete Installation Guide

## Enterprise Knowledge Base Management System
**Stack:** React 18 · Node.js/Express · MySQL 8 · Sequelize ORM

---

## Table of Contents
1. [Prerequisites](#1-prerequisites)
2. [Install MySQL](#2-install-mysql)
3. [Install Node.js](#3-install-nodejs)
4. [Project Setup](#4-project-setup)
5. [Database Setup](#5-database-setup)
6. [Backend Configuration](#6-backend-configuration)
7. [Run the Application](#7-run-the-application)
8. [Demo Credentials](#8-demo-credentials)
9. [Project Structure](#9-project-structure)
10. [API Reference](#10-api-reference)
11. [Role Permissions](#11-role-permissions)
12. [Troubleshooting](#12-troubleshooting)

---

## 1. Prerequisites

| Tool | Minimum Version | Check Command |
|------|----------------|---------------|
| Node.js | 18.x or higher | `node --version` |
| npm | 9.x or higher | `npm --version` |
| MySQL | 8.0 or higher | `mysql --version` |
| Git | Any recent | `git --version` |

---

## 2. Install MySQL

### Windows
1. Download **MySQL Community Installer** from https://dev.mysql.com/downloads/installer/
2. Run the installer and choose **"Developer Default"**
3. Set a root password — **remember it**, you'll need it in step 6
4. Complete installation. MySQL service starts automatically.

**Verify:**
```
mysql -u root -p
```
Enter your password. You should see the `mysql>` prompt.

---

### macOS
**Option A — Homebrew (recommended):**
```bash
brew install mysql
brew services start mysql
mysql_secure_installation    # set a root password
```

**Option B — DMG installer:** Download from https://dev.mysql.com/downloads/mysql/

---

### Ubuntu / Debian Linux
```bash
sudo apt update
sudo apt install mysql-server -y
sudo systemctl start mysql
sudo systemctl enable mysql
sudo mysql_secure_installation   # set root password

# If you can't login with password, fix auth:
sudo mysql
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'YourPassword';
FLUSH PRIVILEGES;
EXIT;
```

---

## 3. Install Node.js

### Using nvm (recommended — works on macOS/Linux/WSL)
```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc   # or restart terminal

# Install and use Node 20 LTS
nvm install 20
nvm use 20
node --version   # should show v20.x.x
```

### Windows (without WSL)
1. Download the LTS installer from https://nodejs.org/
2. Run it — installs both Node.js and npm
3. Restart any open terminals

---

## 4. Project Setup

### Step 1 — Get the project files
If you received a zip file, extract it. Then open a terminal in the project folder.

If cloning from git:
```bash
git clone <your-repo-url>
cd ekbms
```

### Step 2 — Install all dependencies
```bash
# From the project root (installs backend + frontend)
npm run install:all
```

This runs `npm install` in root, `backend/`, and `frontend/` automatically.

**Or install manually:**
```bash
# Root
npm install

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## 5. Database Setup

### Step 1 — Create the database
Open a terminal and connect to MySQL:
```bash
mysql -u root -p
```

Run these commands inside MySQL:
```sql
CREATE DATABASE ekbms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
SHOW DATABASES;   -- verify ekbms_db appears
EXIT;
```

### Step 2 — (Optional) Create a dedicated DB user
Instead of using root, create a separate user:
```sql
CREATE USER 'ekbms_user'@'localhost' IDENTIFIED BY 'StrongPassword123!';
GRANT ALL PRIVILEGES ON ekbms_db.* TO 'ekbms_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## 6. Backend Configuration

### Step 1 — Create the .env file
```bash
cd backend
cp .env.example .env
```

### Step 2 — Edit .env with your settings
Open `backend/.env` in any text editor:

```env
# ── Server ────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ── MySQL ─────────────────────────────────────────
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ekbms_db
DB_USER=root                      # or ekbms_user if you created one
DB_PASSWORD=YourMySQLPassword     # ← CHANGE THIS

# ── JWT (change these secrets in production!) ─────
JWT_SECRET=ekbms_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=ekbms_refresh_secret_key_change_in_production
JWT_REFRESH_EXPIRES_IN=30d

# ── File Uploads ──────────────────────────────────
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
ALLOWED_FILE_TYPES=pdf,doc,docx,ppt,pptx,xls,xlsx,png,jpg,jpeg

# ── Email (optional — for password reset emails) ──
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=noreply@ekbms.com

# ── Frontend URL (CORS) ───────────────────────────
CLIENT_URL=http://localhost:3000
```

> **Gmail app password:** Go to Google Account → Security → 2-Step Verification → App Passwords. Generate one for "Mail". Email is optional — the app works without it.

### Step 3 — Seed the database
```bash
# Still inside the backend/ folder
npm run db:seed
```

This creates:
- All 6 roles
- 4 demo user accounts
- 8 categories
- 15 tags
- 4 sample articles

Expected output:
```
✅ Database synced
✅ Roles created
✅ Users created
✅ Categories created
✅ Tags created
✅ Sample articles created

🎉 Database seeded successfully!
```

---

## 7. Run the Application

### Development mode (both servers together)
```bash
# From the project ROOT folder (not backend or frontend)
cd ..   # if you're still in backend/
npm run dev
```

This starts both servers simultaneously:
- **Backend API:** http://localhost:5000
- **Frontend React:** http://localhost:3000

The browser opens automatically at http://localhost:3000.

---

### Run servers separately (alternative)
**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
```

---

### Verify backend is running
Open http://localhost:5000/api/health in your browser.

Expected response:
```json
{
  "success": true,
  "message": "EKBMS API is running",
  "version": "1.0.0",
  "environment": "development"
}
```

---

## 8. Demo Credentials

| Role | Email | Password | Can do |
|------|-------|----------|--------|
| **Admin** | admin@ekbms.com | Admin@1234 | Everything — user mgmt, reports, all content |
| **Author** | author@ekbms.com | Author@1234 | Create, edit, submit articles |
| **Reviewer** | reviewer@ekbms.com | Review@1234 | Approve or reject pending articles |
| **Employee** | employee@ekbms.com | Employ@1234 | Search and read published articles |

---

## 9. Project Structure

```
ekbms/
├── package.json                  ← Root: runs both servers
│
├── backend/
│   ├── server.js                 ← Express app entry point
│   ├── .env                      ← Your config (not in git)
│   ├── .env.example              ← Config template
│   ├── config/
│   │   ├── database.js           ← Sequelize connection
│   │   └── seed.js               ← Demo data seeder
│   ├── models/
│   │   ├── index.js              ← All models + associations
│   │   ├── User.js               ← UUID PK, bcrypt hooks
│   │   ├── Role.js               ← 6 roles enum
│   │   ├── Article.js            ← Full article with lifecycle
│   │   ├── Category.js           ← Hierarchical categories
│   │   ├── Tag.js + ArticleTag.js← Many-to-many tags
│   │   ├── Attachment.js         ← File uploads
│   │   ├── Comment.js            ← Threaded comments
│   │   ├── Rating.js             ← 1-5 star ratings
│   │   ├── Bookmark.js           ← User bookmarks
│   │   ├── Approval.js           ← Review workflow history
│   │   ├── Version.js            ← Article version history
│   │   └── Analytics.js          ← View/search events log
│   ├── controllers/
│   │   ├── auth.controller.js    ← Login, register, reset
│   │   ├── article.controller.js ← Full CRUD + submit
│   │   └── misc.controller.js    ← Search, approvals, cats, analytics, dashboard
│   ├── middleware/
│   │   ├── auth.middleware.js    ← JWT verify + RBAC
│   │   └── upload.middleware.js  ← Multer file handling
│   ├── routes/                   ← One file per resource
│   ├── services/
│   │   └── email.service.js      ← Nodemailer templates
│   ├── utils/
│   │   └── logger.js             ← Winston logging
│   └── uploads/                  ← Uploaded files (auto-created)
│
└── frontend/
    ├── public/index.html
    └── src/
        ├── App.js                ← Router + route guards
        ├── index.js              ← React DOM entry
        ├── styles/global.css     ← Design system + all styles
        ├── context/
        │   └── AuthContext.js    ← Global auth state
        ├── services/
        │   └── api.js            ← All Axios calls + auto-refresh
        ├── components/
        │   └── layout/
        │       └── AppLayout.js  ← Sidebar + Header
        └── pages/
            ├── auth/             ← Login, Register, ForgotPassword
            ├── dashboard/        ← Stats + recent + top articles
            ├── articles/         ← List, Detail, Editor
            ├── search/           ← Full-text search + tag cloud
            ├── categories/       ← Category CRUD (admin)
            ├── admin/            ← ApprovalQueue, Users, Reports
            └── profile/          ← Edit profile + change password
```

---

## 10. API Reference

All endpoints are prefixed with `/api`.

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Create account |
| POST | `/auth/login` | Public | Login → returns JWT |
| POST | `/auth/logout` | JWT | Invalidate refresh token |
| POST | `/auth/refresh` | Public | Renew access token |
| GET  | `/auth/me` | JWT | Get current user |
| POST | `/auth/forgot-password` | Public | Send reset email |
| POST | `/auth/reset-password` | Public | Reset with token |
| POST | `/auth/change-password` | JWT | Change own password |

### Articles
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/articles` | Optional | List (paginated, filtered) |
| GET | `/articles/:id` | Optional | Get single article |
| POST | `/articles` | Author+ | Create article |
| PUT | `/articles/:id` | Author/Admin | Update article |
| DELETE | `/articles/:id` | Author/Admin | Delete article |
| PATCH | `/articles/:id/submit` | Author | Submit for review |
| GET | `/articles/:id/versions` | JWT | Version history |

### Search
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/search?q=keyword` | Full-text search |
| GET | `/search/suggestions?q=` | Autocomplete |

### Approvals
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/approvals` | Reviewer | Pending queue |
| POST | `/approvals/:id/review` | Reviewer | Approve/reject/revision |

### Categories, Tags, Files, Users, Analytics, Dashboard
All follow standard REST patterns. See route files in `backend/routes/`.

---

## 11. Role Permissions

| Feature | Admin | Author | Reviewer | Employee | HR | Support |
|---------|-------|--------|----------|----------|----|----|
| View published articles | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create articles | ✅ | ✅ | — | — | ✅ | ✅ |
| Edit own articles | ✅ | ✅ | — | — | ✅ | ✅ |
| Submit for review | ✅ | ✅ | — | — | ✅ | ✅ |
| Approve/reject articles | ✅ | — | ✅ | — | — | — |
| View all article statuses | ✅ | ✅ | ✅ | — | ✅ | ✅ |
| Manage categories | ✅ | — | — | — | — | — |
| Manage users | ✅ | — | — | — | — | — |
| View analytics | ✅ | — | — | — | — | — |
| Comment on articles | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Upload files | ✅ | ✅ | — | — | ✅ | ✅ |

---

## 12. Troubleshooting

### "Cannot connect to database"
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```
**Fix:**
```bash
# macOS
brew services restart mysql

# Linux
sudo systemctl restart mysql

# Windows — open Services app and restart "MySQL80"
```

---

### "Access denied for user 'root'@'localhost'"
```bash
# Log in as root and reset password
sudo mysql
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'NewPassword';
FLUSH PRIVILEGES;
EXIT;
```
Then update `DB_PASSWORD` in `backend/.env`.

---

### "Port 5000 already in use"
```bash
# macOS/Linux: find and kill the process
lsof -ti:5000 | xargs kill -9

# Or change the port in backend/.env
PORT=5001
```

---

### "Port 3000 already in use"
The React dev server will prompt: "Something is already running on port 3000. Would you like to run the app on another port?" — press **Y**.

---

### Frontend can't reach the API
Check `frontend/package.json` has:
```json
"proxy": "http://localhost:5000"
```
Restart the frontend dev server after changing this.

---

### Seed fails with "Table already exists"
The seed uses `force: true` which drops and recreates all tables.
If it errors, your MySQL user may lack DROP privilege:
```sql
GRANT ALL PRIVILEGES ON ekbms_db.* TO 'your_user'@'localhost';
FLUSH PRIVILEGES;
```

---

### Module not found errors
```bash
# Delete node_modules and reinstall
rm -rf backend/node_modules frontend/node_modules node_modules
npm run install:all
```

---

### Windows path issues with uploads
Change `UPLOAD_PATH` in `.env` to an absolute path:
```env
UPLOAD_PATH=C:/Users/YourName/ekbms/backend/uploads
```

---

## Production Deployment Notes

For production, also:
1. Set `NODE_ENV=production` in `.env`
2. Change all JWT secrets to long random strings
3. Use a real email provider (SendGrid, AWS SES)
4. Run `cd frontend && npm run build` — serves static files from Express
5. Use a process manager like **PM2**: `pm2 start backend/server.js`
6. Put Nginx or Caddy in front as a reverse proxy
7. Enable MySQL SSL connections

---

*Generated for EKBMS v1.0.0 — React + Node.js/Express + MySQL*
