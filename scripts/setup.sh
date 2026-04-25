#!/bin/bash
# SHNN Setup Script — installs all dependencies

set -e

echo "══════════════════════════════════════════"
echo "  SHNN — Self-Healing Neural Network"
echo "  Setting up dependencies..."
echo "══════════════════════════════════════════"

# ── Python backend ─────────────────────────────────
echo ""
echo "[1/3] Installing Python dependencies..."
pip install -r requirements.txt

# ── Frontend ───────────────────────────────────────
echo ""
echo "[2/3] Installing frontend dependencies..."
cd frontend
npm install
cd ..

# ── Environment config ────────────────────────────
echo ""
echo "[3/3] Checking environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "  Created .env from .env.example"
    echo "  → Edit .env and add your ANTHROPIC_API_KEY for LLM healing"
else
    echo "  .env already exists"
fi

echo ""
echo "══════════════════════════════════════════"
echo "  Setup complete!"
echo ""
echo "  To start:"
echo "    Terminal 1: python run.py"
echo "    Terminal 2: cd frontend && npm run dev"
echo ""
echo "  Then open http://localhost:3000"
echo "══════════════════════════════════════════"
