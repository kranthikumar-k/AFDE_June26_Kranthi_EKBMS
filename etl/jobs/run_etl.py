"""
EKBMS Phase 2 — MAIN ETL JOB
Orchestrates: Extract → Transform → Load
Run: python etl/jobs/run_etl.py
"""
import sys, os, time, json, logging
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from etl.extract.extractor   import ArticleExtractor
from etl.transform.transformer import ArticleTransformer
from etl.load.loader          import AnalyticsLoader

os.makedirs(os.path.join(os.path.dirname(__file__), "../../logs"), exist_ok=True)
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(message)s",
    datefmt="%H:%M:%S",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(os.path.join(os.path.dirname(__file__), "../../logs/etl.log"), mode="a"),
    ]
)
log = logging.getLogger(__name__)

def run_etl():
    log.info("\n" + "═" * 60)
    log.info("  EKBMS PHASE 2 — ETL PIPELINE STARTING")
    log.info("═" * 60)

    start = time.time()
    errors = []

    try:
        # ── Stage 1: Extract ──────────────────────────────────────────────────
        t1 = time.time()
        extracted = ArticleExtractor().run()
        log.info(f"  ⏱ Extract: {time.time()-t1:.2f}s\n")

        # ── Stage 2: Transform ─────────────────────────────────────────────────
        t2 = time.time()
        transformed = ArticleTransformer().run(extracted)
        log.info(f"  ⏱ Transform: {time.time()-t2:.2f}s\n")

        # ── Stage 3: Load ─────────────────────────────────────────────────────
        t3 = time.time()
        loaded = AnalyticsLoader().run(transformed)
        log.info(f"  ⏱ Load: {time.time()-t3:.2f}s\n")

        total = time.time() - start
        summary = loaded["summary"]

        log.info("═" * 60)
        log.info("  ✅ ETL PIPELINE COMPLETED SUCCESSFULLY")
        log.info(f"  Run ID   : {summary['etl_run_id']}")
        log.info(f"  Duration : {total:.2f} seconds")
        log.info(f"  Articles : {summary['source_records']['articles']}")
        log.info(f"  Events   : {summary['source_records']['events']}")
        log.info(f"  Outputs  : {summary['outputs']['total_tables']} tables")
        log.info("")
        log.info("  📊 Analytics Highlights:")
        for k, v in summary["analytics_highlights"].items():
            log.info(f"     {k:35s}: {v}")
        log.info("═" * 60)

        return summary

    except Exception as e:
        log.error(f"  ❌ ETL FAILED: {e}", exc_info=True)
        raise


if __name__ == "__main__":
    os.makedirs(os.path.join(os.path.dirname(__file__), "../../logs"), exist_ok=True)
    run_etl()
