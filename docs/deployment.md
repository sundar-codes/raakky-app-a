# The Raakky Chicken — Cloudflare Deployment Guide

## 1. Prerequisites
- Node.js v18+ (tested on v24.18)
- Cloudflare Account with access to Cloudflare Pages & Cloudflare D1
- Cloudflare CLI (`wrangler`)

## 2. Shared Database Setup (Cloudflare D1)
APP A and APP B share the same Cloudflare D1 database: `raakky-db`.

```bash
# 1. Create the database (if not already existing)
npx wrangler d1 create raakky-db

# 2. Apply initial migration schema to local D1 or remote
npx wrangler d1 execute raakky-db --file=./migrations/0001_initial_schema.sql --local
# For production:
npx wrangler d1 execute raakky-db --file=./migrations/0001_initial_schema.sql --remote
```

## 3. Local Development
```bash
# Run the Vite React frontend
npm run dev

# Or run with Cloudflare Pages Functions locally
npx wrangler pages dev dist --d1=DB=raakky-db
```

## 4. Production Deployment to Cloudflare Pages
```bash
# 1. Build the frontend
npm run build

# 2. Deploy to Cloudflare Pages
npx wrangler pages deploy dist --project-name=raakky-shop-management
```

## 5. Scheduled Workers (Retention Cleanup)
To schedule operational cleanup every Sunday at 02:00 AM UTC:
```toml
[triggers]
crons = ["0 2 * * 0"]
```
The scheduled handler invokes the operational cleanup logic without touching invoices, financial ledgers, or aggregated statistics.
