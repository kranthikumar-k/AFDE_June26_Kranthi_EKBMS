"""
ETL Phase 2 — LOAD MODULE
Writes transformed data to:
  - data/processed/  → clean article and event tables (CSV + JSON)
  - data/output/     → analytics tables ready for API consumption
"""
import os, json, logging
from datetime import datetime
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [LOAD] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

BASE      = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROCESSED = os.path.join(BASE, "data", "processed")
OUTPUT    = os.path.join(BASE, "data", "output")


def _save(df: pd.DataFrame, name: str, folder: str):
    os.makedirs(folder, exist_ok=True)
    csv_path  = os.path.join(folder, f"{name}.csv")
    json_path = os.path.join(folder, f"{name}.json")
    df.to_csv(csv_path, index=False)
    df.to_json(json_path, orient="records", indent=2, date_format="iso")
    log.info(f"  ✅ {name}: {len(df)} rows → {csv_path}")
    return csv_path, json_path


class AnalyticsLoader:

    def build_most_viewed(self, art: pd.DataFrame, n=20) -> pd.DataFrame:
        cols = ["article_id","title","category","sub_category","views","avg_rating",
                "popularity_score","engagement_tier","author_name","updated_date","tags_str"]
        available = [c for c in cols if c in art.columns]
        return (art[art["status"] == "Approved"]
                .nlargest(n, "views")[available]
                .reset_index(drop=True)
                .assign(rank=lambda df: range(1, len(df)+1)))

    def build_category_trends(self, art: pd.DataFrame, evt: pd.DataFrame) -> pd.DataFrame:
        art_stats = art.groupby("category").agg(
            article_count=("article_id","count"),
            total_views=("views","sum"),
            avg_views=("views","mean"),
            avg_rating=("avg_rating","mean"),
            total_downloads=("downloads","sum"),
            total_bookmarks=("bookmark_count","sum"),
        ).round(2).reset_index()

        evt_stats = evt.groupby("category").agg(
            total_events=("event_id","count"),
            search_events=("event_type", lambda x: (x == "search").sum()),
            view_events=("event_type",   lambda x: (x == "view").sum()),
        ).reset_index()

        merged = art_stats.merge(evt_stats, on="category", how="left").fillna(0)
        merged["total_events"] = merged["total_events"].astype(int)
        merged["engagement_index"] = (
            merged["avg_views"] * 0.4 +
            merged["avg_rating"] * 10 * 0.3 +
            (merged["total_events"] / merged["article_count"]) * 0.3
        ).round(2)
        return merged.sort_values("total_views", ascending=False)

    def build_search_analytics(self, evt: pd.DataFrame) -> pd.DataFrame:
        searches = evt[evt["search_query"].notna() & (evt["search_query"] != "")]
        term_counts = (searches
                       .groupby("search_query")
                       .agg(search_count=("event_id","count"),
                            unique_users=("user_role","nunique"),
                            top_department=("department", lambda x: x.mode()[0] if len(x) > 0 else ""),
                            last_searched=("event_date","max"))
                       .reset_index()
                       .sort_values("search_count", ascending=False)
                       .head(30))
        term_counts["last_searched"] = term_counts["last_searched"].astype(str)
        return term_counts

    def build_author_activity(self, art: pd.DataFrame, auth_sum: pd.DataFrame) -> pd.DataFrame:
        monthly = art.groupby(["author_id","author_name","author_dept"]).agg(
            total_articles=("article_id","count"),
            approved=("status", lambda x: (x=="Approved").sum()),
            total_views=("views","sum"),
            avg_rating=("avg_rating","mean"),
            avg_quality=("quality_score","mean"),
            last_activity=("updated_date","max"),
        ).round(2).reset_index()
        monthly["approval_rate_pct"] = (monthly["approved"] / monthly["total_articles"] * 100).round(1)
        return monthly.sort_values("total_views", ascending=False)

    def build_monthly_trend(self, art: pd.DataFrame) -> pd.DataFrame:
        art2 = art.copy()
        art2["created_month"] = pd.to_datetime(art2["created_date"], errors="coerce").dt.to_period("M").astype(str)
        monthly = art2.groupby(["created_month","category"]).agg(
            articles_created=("article_id","count"),
            total_views=("views","sum"),
            avg_views=("views","mean"),
        ).round(2).reset_index()
        return monthly.sort_values(["created_month","category"])

    def build_tag_analytics(self, tag_dim: pd.DataFrame, evt: pd.DataFrame) -> pd.DataFrame:
        return tag_dim.head(40).assign(rank=lambda df: range(1, len(df)+1))

    def build_engagement_report(self, art: pd.DataFrame) -> pd.DataFrame:
        cols = ["article_id","title","category","sub_category","document_type","status",
                "views","unique_visitors","downloads","avg_rating","comment_count",
                "bookmark_count","popularity_score","quality_score","relevance_score",
                "engagement_tier","freshness_label","days_since_updated","needs_review",
                "author_name","created_date","updated_date","tags_str"]
        available = [c for c in cols if c in art.columns]
        return art[available].sort_values("relevance_score", ascending=False)

    def build_dept_usage(self, evt: pd.DataFrame) -> pd.DataFrame:
        return (evt.groupby(["department","category"])
                .agg(events=("event_id","count"),
                     avg_session_sec=("session_duration_sec","mean"))
                .round(1).reset_index()
                .sort_values(["department","events"], ascending=[True,False]))

    def run(self, transformed: dict) -> dict:
        log.info("=" * 50)
        log.info("LOAD STAGE — START")

        art  = transformed["articles"]
        evt  = transformed["events"]
        tags = transformed["tag_dimension"]
        cats = transformed["category_summary"]
        auth = transformed["author_summary"]

        # ── Processed (clean tables) ─────────────────────────────────────────
        log.info("\n── Writing PROCESSED tables ──")
        _save(art,  "articles_clean",   PROCESSED)
        _save(evt,  "events_clean",     PROCESSED)
        _save(tags, "tag_dimension",    PROCESSED)
        _save(cats, "category_summary", PROCESSED)
        _save(auth, "author_summary",   PROCESSED)

        # ── Analytics outputs ─────────────────────────────────────────────────
        log.info("\n── Writing ANALYTICS tables ──")
        most_viewed    = self.build_most_viewed(art)
        cat_trends     = self.build_category_trends(art, evt)
        search_kw      = self.build_search_analytics(evt)
        author_act     = self.build_author_activity(art, auth)
        monthly_trend  = self.build_monthly_trend(art)
        tag_analytics  = self.build_tag_analytics(tags, evt)
        engagement     = self.build_engagement_report(art)
        dept_usage     = self.build_dept_usage(evt)

        _save(most_viewed,   "most_viewed_articles",  OUTPUT)
        _save(cat_trends,    "category_trends",        OUTPUT)
        _save(search_kw,     "search_keyword_analytics",OUTPUT)
        _save(author_act,    "author_activity_report", OUTPUT)
        _save(monthly_trend, "monthly_article_trend",  OUTPUT)
        _save(tag_analytics, "tag_analytics",          OUTPUT)
        _save(engagement,    "engagement_report",      OUTPUT)
        _save(dept_usage,    "department_usage",       OUTPUT)

        # ── ETL Run Summary ────────────────────────────────────────────────────
        summary = {
            "etl_run_id":    f"ETL-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "completed_at":  datetime.now().isoformat(),
            "source_records": {"articles": len(art), "events": len(evt)},
            "outputs": {
                "processed_tables": 5,
                "analytics_tables": 8,
                "total_tables": 13,
            },
            "analytics_highlights": {
                "total_articles":         int(len(art)),
                "approved_articles":      int((art["status"] == "Approved").sum()),
                "total_views":            int(art["views"].sum()),
                "most_viewed_article":    most_viewed.iloc[0]["title"] if len(most_viewed) else "N/A",
                "top_category_by_views":  cat_trends.iloc[0]["category"] if len(cat_trends) else "N/A",
                "total_search_events":    int(len(evt[evt["event_type"]=="search"])),
                "unique_search_terms":    int(len(search_kw)),
                "top_search_term":        search_kw.iloc[0]["search_query"] if len(search_kw) else "N/A",
            }
        }

        summary_path = os.path.join(OUTPUT, "etl_run_summary.json")
        with open(summary_path, "w") as f:
            json.dump(summary, f, indent=2)
        log.info(f"\n  ✅ ETL Summary → {summary_path}")
        log.info("LOAD STAGE — COMPLETE")
        log.info("=" * 50)

        return {"summary": summary, "paths": {"processed": PROCESSED, "output": OUTPUT}}
