#!/usr/bin/env bash
# Deploy KANTOR-AI to Railway.
# Prerequisite: Railway CLI (`npm i -g @railway/cli`) and a Railway account.
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v railway >/dev/null 2>&1; then
  echo "railway CLI not found. Install it with: npm i -g @railway/cli"
  exit 1
fi

if ! railway whoami >/dev/null 2>&1; then
  echo "Not logged in. Opening Railway login..."
  railway login
fi

if [ ! -f .env ]; then
  echo "Missing .env — copy .env.example and fill in LLM_API_KEY + GITHUB_TOKEN."
  exit 1
fi

echo "Linking project (create one named kantor-ai if asked)..."
railway init --name kantor-ai 2>/dev/null || railway link

echo "Uploading variables (LOCAL_PROJECT_PATH is skipped: no Windows paths in the container)"
while IFS= read -r line; do
  case "$line" in
    ''|\#*) continue ;;
  esac
  key="${line%%=*}"
  value="${line#*=}"
  case "$key" in
    LOCAL_PROJECT_PATH|PORT|DATA_DIR|AGENT_AUTORUN) continue ;;
  esac
  railway variables --set "${key}=${value}" >/dev/null
done < .env

railway variables --set "AGENT_AUTORUN=1" >/dev/null
railway variables --set "DATA_DIR=/app/data" >/dev/null

echo "Building and deploying..."
railway up --detach

echo "Generating public domain..."
railway domain || true

echo
echo "Done. Open the domain above, or run: railway open"
echo "Tip: attach a volume at /app/data so state + reports survive redeploys."
