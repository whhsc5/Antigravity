#!/usr/bin/env bash
# FitLedger Automated Maintenance Script
# Intended for weekly cron or self-hosted n8n execution on Oracle Cloud ARM VM.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

export PYTHONPATH="$REPO_ROOT"

echo "[1/5] Running idempotent source manifest ingestion..."
python3 -m pipeline.ingest

echo "[2/5] Running data quality validation & polite link health check..."
python3 -m pipeline.validate --check-links --max-links 20

echo "[3/5] Exporting verified catalog for Astro static site..."
python3 -m pipeline.export_site_data

echo "[4/5] Rebuilding static site bundle..."
if [ -d "$REPO_ROOT/web/node_modules" ]; then
  (cd "$REPO_ROOT/web" && npm run build)
else
  echo "Skipping npm build (web/node_modules not installed)."
fi

echo "[5/5] Generating weekly executive & exception digest..."
python3 -m pipeline.weekly_report

if [ -n "${WEEKLY_REPORT_WEBHOOK_URL:-}" ]; then
  echo "Posting weekly digest JSON to configured webhook..."
  curl -fsS -X POST -H "Content-Type: application/json" \
    --data-binary "@data/exports/latest_weekly_report.json" \
    "$WEEKLY_REPORT_WEBHOOK_URL" || echo "Warning: webhook delivery failed"
fi

echo "FitLedger maintenance cycle completed cleanly."
