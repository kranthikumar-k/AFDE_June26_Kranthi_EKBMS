"""
ETL Phase 2 — EXTRACT MODULE
Reads raw data sources: JSON, CSV, simulated DB records
Outputs validated raw DataFrames for the Transform stage
"""
import json, csv, os, logging
from datetime import datetime
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [EXTRACT] %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger(__name__)

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW  = os.path.join(BASE, "data", "raw")

class ArticleExtractor:
    """Extract articles from JSON and CSV sources, merge and deduplicate."""

    def extract_json(self, path: str) -> pd.DataFrame:
        log.info(f"Extracting JSON: {path}")
        with open(path) as f:
            data = json.load(f)
        articles = data.get("articles", data) if isinstance(data, dict) else data
        df = pd.DataFrame(articles)
        log.info(f"  → {len(df)} records from JSON")
        return df

    def extract_csv(self, path: str) -> pd.DataFrame:
        log.info(f"Extracting CSV: {path}")
        df = pd.read_csv(path, dtype=str)
        log.info(f"  → {len(df)} records from CSV")
        return df

    def validate_schema(self, df: pd.DataFrame, required_cols: list) -> pd.DataFrame:
        missing = [c for c in required_cols if c not in df.columns]
        if missing:
            log.warning(f"  ⚠ Missing columns: {missing} — will fill with None")
            for c in missing:
                df[c] = None
        null_counts = df[required_cols].isnull().sum()
        issues = null_counts[null_counts > 0]
        if not issues.empty:
            log.warning(f"  ⚠ Null values detected:\n{issues.to_string()}")
        return df

    def run(self) -> dict:
        log.info("=" * 50)
        log.info("EXTRACT STAGE — START")

        # Articles
        art_json = self.extract_json(os.path.join(RAW, "articles_raw.json"))
        art_csv  = self.extract_csv(os.path.join(RAW, "articles_raw.csv"))

        REQUIRED_ART = ["article_id","title","category","category_id","sub_category",
                        "status","author_id","author_name","created_date","views","tags_str"]
        art_json = self.validate_schema(art_json, REQUIRED_ART)

        # Events
        evt_json = self.extract_json(os.path.join(RAW, "search_events_raw.json"))
        evt_csv  = self.extract_csv(os.path.join(RAW, "search_events_raw.csv"))

        REQUIRED_EVT = ["event_id","event_type","article_id","user_role","category","event_date","department"]
        evt_json = self.validate_schema(evt_json, REQUIRED_EVT)

        log.info(f"EXTRACT COMPLETE — Articles: {len(art_json)}, Events: {len(evt_json)}")
        log.info("=" * 50)

        return {
            "articles_df": art_json,
            "articles_csv_df": art_csv,
            "events_df": evt_json,
            "events_csv_df": evt_csv,
            "extract_timestamp": datetime.now().isoformat(),
            "source_counts": {
                "articles_json": len(art_json),
                "articles_csv": len(art_csv),
                "events_json": len(evt_json),
            }
        }


if __name__ == "__main__":
    result = ArticleExtractor().run()
    print("\nExtracted DataFrames:")
    for k, v in result.items():
        if isinstance(v, pd.DataFrame):
            print(f"  {k}: {len(v)} rows × {len(v.columns)} cols")
