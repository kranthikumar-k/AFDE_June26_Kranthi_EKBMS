# EKBMS — Enterprise Knowledge Base Management System
## Phase 1 + Phase 2: ETL Pipeline & Analytics

---

## Project Overview

The Enterprise Knowledge Base Management System (EKBMS) is a full-stack web application that centralizes organizational knowledge across HR Policies, IT Support, Infrastructure, Training Materials, Finance, and Operations.

**Phase 1** covers the core knowledge base — article management, user roles, approval workflows, search, and file management.

**Phase 2** extends Phase 1 with an ETL pipeline that extracts, transforms, and loads article data into analytics tables, which are then displayed on a live reporting dashboard.

---

## Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React.js, Axios, React Router     |
| Backend    | Node.js, Express.js, Sequelize    |
| Database   | MySQL 8                           |
| ETL        | Python 3, Pandas, NumPy           |
| Analytics  | JSON/CSV flat files (ETL output)  |

---

## ETL Workflow

```
datasets/                          ← Input CSV files
    articles_dataset.csv
    search_events_dataset.csv
         │
         ▼
etl/extract/extractor.py           ← STAGE 1: EXTRACT
    - Reads articles_dataset.csv and search_events_dataset.csv
    - Validates schema and required columns
    - Reports null values and missing fields
    - Outputs: validated Pandas DataFrames
         │
         ▼
etl/transform/transformer.py       ← STAGE 2: TRANSFORM
    - Cleans text fields (strip, normalize whitespace)
    - Parses and standardizes date columns
    - Deduplicates on article_id
    - Computes popularity_score (views × 50% + rating × 25% + bookmarks × 15% + comments × 10%)
    - Computes quality_score (rating + word_count + attachments + tag_count + status)
    - Computes relevance_score (popularity × 40% + quality × 40% + category_weight × 20%)
    - Assigns engagement_tier (Very Low / Low / Medium / High / Very High)
    - Assigns freshness_label (Very Fresh / Fresh / Moderate / Stale / Outdated)
    - Builds tag dimension table
    - Builds category summary table
    - Builds author summary table
         │
         ▼
etl/load/loader.py                 ← STAGE 3: LOAD
    - Writes 5 processed tables to data/processed/
    - Generates 8 analytics tables in data/output/
    - Writes ETL run summary (run ID, duration, highlights)
         │
         ▼
data/output/                       ← Analytics tables (13 files)
    most_viewed_articles.json/.csv
    category_trends.json/.csv
    search_keyword_analytics.json/.csv
    author_activity_report.json/.csv
    monthly_article_trend.json/.csv
    tag_analytics.json/.csv
    engagement_report.json/.csv
    department_usage.json/.csv
    etl_run_summary.json
         │
         ▼
backend/controllers/analytics.controller.js  ← Reads ETL output files
         │
         ▼
frontend/src/pages/admin/ReportsDashboard.js ← Displays analytics
```

---

## Dataset Description

### datasets/articles_dataset.csv
120 knowledge base articles across 6 categories:

| Column | Description |
|--------|-------------|
| article_id | Unique article identifier (e.g. HR-001, IT-001) |
| title | Article title |
| category | One of: HR Policies, IT Support, Infrastructure, Training Materials, Finance, Operations |
| sub_category | Sub-topic within the category |
| status | Approved / Pending Approval / Draft / Archived |
| author_name | Author's full name |
| views | Total view count |
| avg_rating | Average user rating (1–5) |
| tags_str | Comma-separated tags |
| created_date | Article creation date |
| word_count | Estimated word count |

### datasets/search_events_dataset.csv
500 simulated user interaction events:

| Column | Description |
|--------|-------------|
| event_id | Unique event identifier |
| event_type | search / view / download / bookmark |
| search_query | Search keyword entered by user |
| article_id | Article that was interacted with |
| user_role | Role of the user performing the action |
| department | Department of the user |
| event_date | Timestamp of the event |
| session_duration_sec | Time spent on the article |

---

## ETL Computed Fields

| Field | Formula |
|-------|---------|
| popularity_score | views×0.5 + avg_rating×0.25 + bookmarks×0.15 + comments×0.10 |
| quality_score | avg_rating×15 + (word_count/1200)×20 + has_attachment×10 + tag_count×1.25 + status_rank×5 |
| relevance_score | popularity×0.4 + quality×0.4 + category_weight×20 |
| engagement_tier | Cut into 5 buckets: Very Low (0–20), Low (20–40), Medium (40–60), High (60–80), Very High (80–100) |
| freshness_label | Based on days_since_updated: ≤30=Very Fresh, ≤90=Fresh, ≤180=Moderate, ≤365=Stale, >365=Outdated |

---

## Analytics Tables Generated

| Table | Rows | Description |
|-------|------|-------------|
| articles_clean | 120 | Cleaned and enriched articles |
| events_clean | 500 | Cleaned user events |
| most_viewed_articles | 20 | Top articles ranked by views |
| category_trends | 6 | Per-category stats and engagement |
| search_keyword_analytics | 25 | Top search terms with counts |
| author_activity_report | 6 | Author contribution metrics |
| monthly_article_trend | 60 | Article creation over time |
| tag_analytics | 40 | Tag usage counts |
| engagement_report | 120 | Full engagement scoring per article |
| department_usage | 42 | KB usage broken down by department |
| tag_dimension | 392 | All unique tags with article counts |
| category_summary | 6 | Category-level aggregates |
| author_summary | 6 | Author-level aggregates |

---

## How to Run

### Prerequisites
- Node.js 18+
- Python 3.10+
- MySQL 8

### Setup
```bash
# Install Node dependencies
npm run install:all

# Install Python ETL dependencies
pip install -r requirements.txt

# Configure database
cd backend
cp .env.example .env
# Edit .env and set DB_PASSWORD

# Seed database
npm run db:seed
```

### Run ETL Pipeline
```bash
# From project root
python scripts/generate_raw_dataset.py
python etl/jobs/run_etl.py
```

Expected output:
```
✅ ETL PIPELINE COMPLETED SUCCESSFULLY
   Run ID   : ETL-20260521xxxxxx
   Duration : 0.18 seconds
   Articles : 120
   Events   : 500
   Outputs  : 13 tables
```

### Start Application
```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:9000

### View Analytics Dashboard
1. Login with admin@ekbms.com / Admin@1234
2. Click **Reports** in the sidebar
3. Browse 5 analytics tabs: Overview, Most Viewed, Search Keywords, Author Activity, Engagement

---

## Demo Credentials

| Role     | Email                 | Password     |
|----------|-----------------------|--------------|
| Admin    | admin@ekbms.com       | Admin@1234   |
| Author   | author@ekbms.com      | Author@1234  |
| Reviewer | reviewer@ekbms.com    | Review@1234  |
| Employee | employee@ekbms.com    | Employ@1234  |

---

## Project Structure

```
ekbms/
├── datasets/                    ← Input CSV datasets
│   ├── articles_dataset.csv
│   ├── search_events_dataset.csv
│   ├── category_trends.csv
│   ├── engagement_report.csv
│   └── most_viewed_articles.csv
├── backend/                     ← Node.js/Express API
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   └── server.js
├── frontend/                    ← React.js UI
│   └── src/
│       ├── pages/
│       └── services/
├── etl/                         ← Python ETL Pipeline
│   ├── extract/extractor.py
│   ├── transform/transformer.py
│   ├── load/loader.py
│   └── jobs/run_etl.py
├── scripts/
│   └── generate_raw_dataset.py
├── data/
│   ├── raw/
│   ├── processed/
│   └── output/
└── requirements.txt
```

---

## GitHub Commit Guide

Push your project and commit daily:

```bash
# First time setup
git init
git add .
git commit -m "Phase 1: Initial EKBMS implementation"
git branch -M main
git remote add origin https://github.com/yourusername/ekbms.git
git push -u origin main

# Daily commits for Phase 2
git add .
git commit -m "Phase 2 Day 1: ETL pipeline - extract and transform stages"
git push

git add .
git commit -m "Phase 2 Day 2: ETL load stage and analytics API endpoints"
git push

git add .
git commit -m "Phase 2 Day 3: Reports dashboard and analytics frontend"
git push
```

---

## Screenshots Required for Submission

1. ETL pipeline terminal output (run `python etl/jobs/run_etl.py`)
2. Reports dashboard — Overview tab
3. Reports dashboard — Most Viewed tab
4. Reports dashboard — Engagement tab
5. API response in Postman (`/api/analytics/most-viewed`)
