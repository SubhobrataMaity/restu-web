# Restaurant OS

Multi-tenant restaurant POS and management platform. Single command starts the full stack.

---

## Setup

### Prerequisites
- Node.js 22+
- A [Supabase](https://supabase.com) project (free tier works)

### 1. Install all dependencies

```bash
npm run install:all
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env` with your Supabase values (all in one place):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # Settings → API
SUPABASE_ANON_KEY=your-anon-key                   # Settings → API

# Session pooler URL — Settings → Database → Session Pooler (port 5432)
DATABASE_URL=postgresql://postgres.xxxx:password@aws-0-region.pooler.supabase.com:5432/postgres
```

### 3. Push schema to Supabase

```bash
npm run db:push
```

### 4. Seed demo data (optional)

```bash
npm run db:seed
```

### 5. Run

```bash
npm run dev
```

This starts both servers simultaneously:
- **API** → http://localhost:3000
- **Web** → http://localhost:3001

### Test from phones or other devices on your Wi-Fi

Run `npm run dev` on the computer that will host the app locally. Startup prints a **LAN access** URL such as `http://192.168.1.25:3001`; open that URL in browsers on the other devices. Keep the computer running and make sure all devices are on the same non-guest Wi-Fi network. Sign in on each device as usual.

If another device cannot connect, allow Node.js through Windows Defender Firewall on **Private networks** (or allow inbound TCP ports `3000` and `3001`), and check that the router does not have AP/client isolation enabled. This is local-network access, not an internet deployment. The app still uses its configured Supabase project for authentication and database access, so those services need internet connectivity.

### Silent bill printing on Windows

Browsers normally show a print dialog. To print bills directly to the Windows default printer, start the POS browser with kiosk printing enabled:

```powershell
.\scripts\start-kiosk.ps1
```

The script opens Chrome with a dedicated POS browser profile. Sign in to the app in that profile once; later launches reuse the session. Choose Edge with `-Browser Edge`, or pass the app URL with `-Url "http://<POS-computer-LAN-IP>:3001"` when the browser is on another device. Set the desired receipt printer as that computer's Windows default printer first. Only roles permitted to generate bills (owner and manager) see the Print button.

Kiosk printing applies only to the browser started by this script; browsers opened normally will continue to show their print dialog.

---

## Demo credentials (after seeding)

Password for all accounts: `SpiceGarden@Demo1`

| Role | Email |
|------|-------|
| Owner | owner@spicegarden.demo |
| Manager | manager@spicegarden.demo |
| Waiter | waiter@spicegarden.demo |
| Kitchen | kitchen@spicegarden.demo |

---

## Environment variables (root `.env`)

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your project URL — Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key — Supabase → Settings → API |
| `SUPABASE_ANON_KEY` | Anon/public key — Supabase → Settings → API |
| `DATABASE_URL` | Session pooler connection string — Supabase → Settings → Database |
| `PORT` | API port, default `3000` |
| `REDIS_URL` | Optional. Enables caching and realtime pub/sub for multi-instance |
| `SMTP_HOST` | Optional. Email notifications |

---

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start API + Web simultaneously |
| `npm run install:all` | Install root + backend + web deps |
| `npm run db:push` | Push Prisma schema to Supabase |
| `npm run db:seed` | Seed demo restaurant data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset and re-seed database |
| `npm run build` | Production build for both projects |

---

## Architecture

```
┌─────────────────────────────┐
│  Web (Next.js 15) :3001     │
│  Supabase Auth (browser)    │
└──────────┬──────────────────┘
           │  REST + Socket.io
           │  Bearer: Supabase JWT (ES256)
           ▼
┌─────────────────────────────┐
│  Fastify API :3000          │
│  JWKS verification          │
│  Prisma ORM                 │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│  Supabase                   │
│  PostgreSQL + Auth          │
└─────────────────────────────┘
```
