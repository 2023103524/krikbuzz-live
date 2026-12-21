# Krikbuzz Live

Real-time full-stack cricket match centre built with Node.js, Express, and React (Vite).

## Local Setup

### Prerequisites
- Node.js 18+ (for `--watch` support and native `fetch`)
- npm

### 1. Environment Variables
Copy the example environment files if they are not already present:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run Locally

Start the backend API server (default port `5000`):

```bash
cd server
npm run dev
```

In a separate terminal, start the frontend Vite dev server (default port `5173`):

```bash
cd client
npm run dev
```

Verify the backend health endpoint directly at `http://localhost:5000/health` or open `http://localhost:5173` in your browser.

## Test Logins

_Placeholder — authentication will be implemented in a later step._

## Feature Status

- [x] Step 1: Monorepo skeleton & local health check
- [ ] Step 2: Database & core domain models
- [ ] Step 3: Authentication & role-based access
- [ ] Step 4: Real-time WebSocket match updates & ball simulator
- [ ] Step 5: LLM-powered match insights

## AI Usage Log

_Placeholder — document AI-assisted design, code generation, and review notes here._
