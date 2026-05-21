"""
ETL Phase 2 — TRANSFORM MODULE
Cleans, normalizes, enriches, and categorizes article + event data.
Produces clean DataFrames ready for the Load stage.
"""
import os, re, logging
import pandas as pd
import numpy as np
from datetime import datetime

logging.basicConfig(level=logging.INFO, format="%(asctime)s [TRANSFORM] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# ─── REFERENCE LOOKUPS ───────────────────────────────────────────────────────
CATEGORY_WEIGHTS = {
    "HR Policies": 0.90, "IT Support": 1.00, "Infrastructure": 0.70,
    "Training Materials": 0.85, "Finance": 0.80, "Operations": 0.75,
}

STATUS_ORDER = {
    "Approved": 5, "Pending Approval": 4, "Draft": 3, "Archived": 2, "Rejected": 1
}

DOC_TYPE_PRIORITY = {
    "Policy": 5, "SOP": 5, "Runbook": 4, "How-To Guide": 4,
    "Troubleshooting Guide": 4, "Training Module": 3, "FAQ": 3,
    "Checklist": 3, "Reference": 2, "Technical Documentation": 2, "E-Learning": 2
}


class ArticleTransformer:

    def clean_text(self, series: pd.Series) -> pd.Series:
        return (series
                .astype(str)
                .str.strip()
                .str.replace(r'\s+', ' ', regex=True)
                .str.replace(r'[^\w\s\-&./(),:@#]', '', regex=True))

    def clean_articles(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Cleaning article records...")
        df = df.copy()

        # Text fields
        df["title"]       = self.clean_text(df["title"])
        df["category"]    = self.clean_text(df["category"])
        df["sub_category"]= self.clean_text(df["sub_category"])
        df["author_name"] = self.clean_text(df["author_name"])

        # Dates
        for col in ["created_date", "updated_date"]:
            if col in df.columns:
                df[col] = pd.to_datetime(df[col], errors="coerce").dt.strftime("%Y-%m-%d")

        # Numerics — coerce and fill
        for col in ["views","downloads","comment_count","bookmark_count","word_count","attachment_count"]:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype(int)

        df["avg_rating"] = pd.to_numeric(df.get("avg_rating"), errors="coerce").fillna(0).round(2)

        # Status normalisation
        valid_statuses = set(STATUS_ORDER.keys())
        df["status"] = df["status"].str.title().str.strip()
        df["status"] = df["status"].where(df["status"].isin(valid_statuses), "Draft")

        # Tags: normalise to lowercase, deduplicate
        df["tags_str"] = (df["tags_str"]
                          .astype(str)
                          .str.lower()
                          .str.replace(r"['\[\] ]", "", regex=True)
                          .str.strip(","))
        df["tag_list"] = df["tags_str"].apply(
            lambda t: list(dict.fromkeys([x.strip() for x in t.split(",") if x.strip()]))
        )
        df["tag_count"] = df["tag_list"].apply(len)

        # Dedup on article_id — keep latest updated
        df = df.sort_values("updated_date", ascending=False).drop_duplicates("article_id")
        log.info(f"    After dedup: {len(df)} articles")
        return df

    def enrich_articles(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Enriching articles with computed fields...")
        df = df.copy()

        # Popularity score (0–100)
        max_views = df["views"].max() or 1
        df["popularity_score"] = (
            (df["views"] / max_views) * 50 +
            (df["avg_rating"] / 5.0) * 25 +
            (df.get("bookmark_count", pd.Series(0, index=df.index)) /
             (df.get("bookmark_count", pd.Series(0, index=df.index)).max() or 1)) * 15 +
            (df.get("comment_count", pd.Series(0, index=df.index)) /
             (df.get("comment_count", pd.Series(0, index=df.index)).max() or 1)) * 10
        ).round(2)

        # Engagement tier
        df["engagement_tier"] = pd.cut(
            df["popularity_score"],
            bins=[0, 20, 40, 60, 80, 100],
            labels=["Very Low", "Low", "Medium", "High", "Very High"],
            include_lowest=True
        )

        # Freshness (days since updated)
        today = pd.Timestamp.today().normalize()
        df["days_since_updated"] = (today - pd.to_datetime(df["updated_date"], errors="coerce")).dt.days.fillna(999).astype(int)
        df["freshness_label"] = pd.cut(
            df["days_since_updated"],
            bins=[-1, 30, 90, 180, 365, 9999],
            labels=["Very Fresh", "Fresh", "Moderate", "Stale", "Outdated"]
        )

        # Status numeric rank
        df["status_rank"] = df["status"].map(STATUS_ORDER).fillna(0).astype(int)

        # Document type priority
        df["doc_priority"] = df.get("document_type", pd.Series("Reference", index=df.index)).map(DOC_TYPE_PRIORITY).fillna(2).astype(int)

        # Content quality score
        df["quality_score"] = (
            df["avg_rating"] * 15 +
            (df.get("word_count", pd.Series(600, index=df.index)).clip(0, 1200) / 1200) * 20 +
            df.get("has_attachment", pd.Series(False, index=df.index)).astype(int) * 10 +
            (df["tag_count"].clip(0, 8) / 8) * 10 +
            df["status_rank"] * 5 +
            df["doc_priority"] * 5
        ).round(2)

        # Category weight factor
        df["category_weight"] = df["category"].map(CATEGORY_WEIGHTS).fillna(0.75)

        # Weighted relevance (for search ranking)
        df["relevance_score"] = (df["popularity_score"] * 0.4 + df["quality_score"] * 0.4 + df["category_weight"] * 20).round(2)

        # Flag articles needing review
        df["needs_review"] = (
            (df["status"] == "Draft") |
            (df["days_since_updated"] > 180) |
            (df["avg_rating"] < 3.0)
        )

        log.info(f"    Enrichment complete. Quality score range: {df['quality_score'].min():.1f}–{df['quality_score'].max():.1f}")
        return df

    def clean_events(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Cleaning event records...")
        df = df.copy()

        df["event_date"] = pd.to_datetime(df["event_date"], errors="coerce")
        df["search_query"] = df["search_query"].astype(str).str.lower().str.strip()
        df["search_query"] = df["search_query"].replace({"nan": "", "none": ""})
        df["session_duration_sec"] = pd.to_numeric(df.get("session_duration_sec"), errors="coerce").fillna(0).astype(int)

        # Extract date parts for time-series analytics
        df["event_month"]    = df["event_date"].dt.to_period("M").astype(str)
        df["event_week"]     = df["event_date"].dt.to_period("W").astype(str)
        df["event_hour"]     = df["event_date"].dt.hour
        df["event_dayofweek"]= df["event_date"].dt.day_name()
        df["is_weekend"]     = df["event_date"].dt.dayofweek >= 5

        df = df.dropna(subset=["event_date", "article_id"])
        log.info(f"    After cleaning: {len(df)} events")
        return df

    def build_tag_dimension(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Building tag dimension table...")
        tag_rows = []
        for _, row in df.iterrows():
            for tag in row.get("tag_list", []):
                tag_rows.append({"tag": tag, "article_id": row["article_id"], "category": row["category"]})
        tag_df = pd.DataFrame(tag_rows)
        tag_counts = tag_df.groupby("tag").agg(
            article_count=("article_id", "count"),
            categories=("category", lambda x: ",".join(sorted(set(x))))
        ).reset_index()
        tag_counts = tag_counts.sort_values("article_count", ascending=False)
        log.info(f"    {len(tag_counts)} unique tags across all articles")
        return tag_counts

    def build_category_summary(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Building category summary...")
        summary = df.groupby("category").agg(
            total_articles      =("article_id", "count"),
            approved_articles   =("status", lambda x: (x == "Approved").sum()),
            pending_articles    =("status", lambda x: (x == "Pending Approval").sum()),
            draft_articles      =("status", lambda x: (x == "Draft").sum()),
            total_views         =("views", "sum"),
            avg_views           =("views", "mean"),
            avg_rating          =("avg_rating", "mean"),
            avg_popularity      =("popularity_score", "mean"),
            avg_quality         =("quality_score", "mean"),
            total_downloads     =("downloads", "sum"),
            total_bookmarks     =("bookmark_count", "sum"),
            articles_needing_review=("needs_review", "sum"),
        ).round(2).reset_index()
        return summary

    def build_author_summary(self, df: pd.DataFrame) -> pd.DataFrame:
        log.info("  Building author summary...")
        summary = df.groupby(["author_id","author_name","author_role","author_dept"]).agg(
            total_articles   =("article_id","count"),
            approved         =("status", lambda x:(x=="Approved").sum()),
            pending          =("status", lambda x:(x=="Pending Approval").sum()),
            drafts           =("status", lambda x:(x=="Draft").sum()),
            total_views      =("views","sum"),
            avg_rating       =("avg_rating","mean"),
            avg_quality      =("quality_score","mean"),
            total_downloads  =("downloads","sum"),
        ).round(2).reset_index()
        summary["approval_rate"] = (summary["approved"] / summary["total_articles"] * 100).round(1)
        return summary

    def run(self, extracted: dict) -> dict:
        log.info("=" * 50)
        log.info("TRANSFORM STAGE — START")

        art_df = extracted["articles_df"]
        evt_df = extracted["events_df"]

        # Clean
        art_clean = self.clean_articles(art_df)
        evt_clean = self.clean_events(evt_df)

        # Enrich
        art_enriched = self.enrich_articles(art_clean)

        # Dimensions
        tag_dim  = self.build_tag_dimension(art_enriched)
        cat_sum  = self.build_category_summary(art_enriched)
        auth_sum = self.build_author_summary(art_enriched)

        log.info("TRANSFORM COMPLETE")
        log.info(f"  Articles: {len(art_enriched)} | Events: {len(evt_clean)} | Tags: {len(tag_dim)} unique")
        log.info("=" * 50)

        return {
            "articles":          art_enriched,
            "events":            evt_clean,
            "tag_dimension":     tag_dim,
            "category_summary":  cat_sum,
            "author_summary":    auth_sum,
            "transform_timestamp": datetime.now().isoformat(),
        }
