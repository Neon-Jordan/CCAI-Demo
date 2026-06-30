#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="/opt/homebrew/bin:/opt/homebrew/opt/python@3.12/libexec/bin:$PATH"

echo "Starting CCAI-Demo local dev (hot reload enabled)"
echo "Project root: $ROOT"
echo ""

if ! nc -z localhost 27017 2>/dev/null; then
  echo "Starting MongoDB..."
  brew services start mongodb-community@8.0
fi

if ! nc -z localhost 11434 2>/dev/null; then
  echo "Starting Ollama..."
  brew services start ollama
fi

cleanup() {
  echo ""
  echo "Stopping dev servers..."
  jobs -p | xargs kill 2>/dev/null || true
}
trap cleanup EXIT INT TERM

cd "$ROOT/multi_llm_chatbot_backend"
source venv/bin/activate
echo "→ Backend: http://localhost:8000 (uvicorn --reload)"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

cd "$ROOT/phd-advisor-frontend"
echo "→ Frontend: http://localhost:3000 (react-scripts start)"
BROWSER=none npm start &
FRONTEND_PID=$!

wait $BACKEND_PID $FRONTEND_PID
