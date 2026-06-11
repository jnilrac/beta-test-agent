# Beta Test Agent

An AI-powered beta testing system that dispatches Playwright tests across every device on your Tailscale network, orchestrated by a Google Antigravity (AGY) agent.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router, TypeScript) |
| Backend | Python FastAPI + SSE |
| AI Agent | Google Antigravity SDK |
| Testing | Playwright (pytest) |
| Network | Tailscale |
| Database | SQLite (aiosqlite) |

## Project Structure

```
Beta Test Agent/
├── backend/          # FastAPI + AGY agent
│   ├── agent/        # AGY agent + custom tools
│   ├── api/          # FastAPI routes
│   ├── tests/        # Playwright test suites
│   └── .env          # API keys (gitignored)
└── frontend/         # Next.js dashboard
```

## Setup

### 1. Backend

```bash
cd backend

# Activate the virtual environment
source .venv/bin/activate

# Install Playwright browsers (first time only)
playwright install chromium

# Copy env and add your Gemini API key
cp .env.example .env
# edit .env and set GEMINI_API_KEY

# Start the API server
uvicorn api.app:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install        # already done during scaffold
npm run dev        # starts on http://localhost:3000
```

### 3. Usage

1. Open `http://localhost:3000`
2. The **Devices** panel shows all online Tailscale peers (auto-refreshes every 10s)
3. Enter a **Target URL** (any URL reachable on your Tailscale network)
4. Select a **Test Suite** and click **Run Tests**
5. Watch live agent output stream in the **Agent Output** terminal
6. Results are saved and browsable in **Run History**

## Tailscale Network (detected at setup)

| Node | IP | OS |
|------|----|----|
| oem-lenovo-ideapad-330-17ikb (this machine) | 100.99.92.31 | Linux |
| iphone171 | 100.90.7.113 | iOS (manual review) |
| secant-command-prod | 100.70.143.119 | Linux |
| secant-ldplayer-win | 100.85.108.67 | Windows |

> iOS devices are automatically flagged as **manual review required** since Playwright cannot automate real iOS browsers remotely.

## Adding Test Suites

Add a new `tests/<suite_name>.py` file using pytest + playwright. The `BTA_TARGET_URL` env var is injected automatically. Then select it in the dashboard dropdown.

## Architecture

```
Next.js Dashboard
      │ HTTP + SSE
FastAPI Backend  (port 8000)
      │ python async
AGY Beta Test Agent  (google-antigravity)
      │ tools
 ┌────┴───────────────────┐
 │  get_tailscale_devices │
 │  run_playwright_test   │
 │  aggregate_results     │
 └────────────────────────┘
```
