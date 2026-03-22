# estim-app-api backend

## Prerequisites
- Node.js 20+
- npm 10+
- A Neon PostgreSQL database URL in `DATABASE_URL`

## PowerShell version check
```powershell
$PSVersionTable.PSVersion
```

## Environment setup
1. Put your real connection string in `.dev.vars`:
```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
```
2. `.dev.vars` is ignored by git. Use `.env.example` only as a template.

## Install dependencies
PowerShell 5.1:
```powershell
npm install
npm run prisma:generate
```

PowerShell 7+:
```powershell
npm install && npm run prisma:generate
```

## Prisma workflow
Create initial migration (local/dev):
PowerShell 5.1:
```powershell
npm run prisma:migrate
```

PowerShell 7+:
```powershell
npm run prisma:migrate
```

Apply committed migrations (CI/prod):
```powershell
npm run prisma:deploy
```

## Run API in Node
```powershell
npm run dev:node
```

## Run API as Cloudflare Worker
```powershell
npm run dev:worker
```

## Health checks
- `GET /health`
- `GET /db/ping`

Expected `GET /health` response:
```json
{
  "ok": true,
  "service": "estim-app-api",
  "date": "2026-02-28T00:00:00.000Z"
}
```

Expected `GET /db/ping` response (when DB is reachable):
```json
{
  "ok": true,
  "db": "up",
  "latencyMs": 12.34
}
```