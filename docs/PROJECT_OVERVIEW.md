# Restaurant OS — Current Project Overview

## What this project is

Restaurant OS is a multi-tenant restaurant point-of-sale and operations
platform. It brings ordering, kitchen workflows, inventory, staff operations,
and reporting together around a shared API and PostgreSQL database. Each
restaurant's data is scoped to its tenant, with owner, manager, waiter, and
kitchen roles represented in the application.

The repository currently contains a backend API and three client applications:
a browser-based web dashboard, a handheld mobile app, and a tablet app.

## Applications

| Component | Current role | Main technologies |
|---|---|---|
| `backend/` | REST API, authentication and authorization, business rules, database access, realtime events, and background work | TypeScript, Fastify 5, Prisma, PostgreSQL, Socket.IO |
| `web/` | Browser dashboard for restaurant setup and day-to-day operations, including POS, orders, tables, menu, inventory, staff, salary, closing, and reports | Next.js 15, React 19, Supabase Auth |
| `mobile/` | Handheld client with POS, kitchen display, dashboard, and account screens | Expo 52, React Native |
| `tab/` | Tablet-oriented dashboard, billing, and account client | Expo 52, React Native |

The API is mounted under `/api/v1`. It verifies Supabase-issued JWTs and checks
restaurant membership and role before allowing tenant-scoped operations.
Clients use HTTP APIs for data and Socket.IO for realtime updates.

## Main capabilities in the current codebase

- **Point of sale and orders:** menu-based order entry, table association,
  order batches, preparation/delivery statuses, and payment status tracking.
- **Kitchen workflows:** kitchen-facing order and batch status flows, including
  the mobile kitchen display.
- **Inventory and recipes:** raw stock, processing into usable stock, recipes,
  adjustments, wastage records, and order-related inventory usage.
- **Restaurant administration:** restaurant configuration, users and roles,
  tables, menu items, and onboarding.
- **Staff operations:** staff records, salary records, notifications, and
  audit history.
- **Financial operations:** daily closing sessions, a financial ledger, and
  reporting and dashboard endpoints.

PostgreSQL is accessed through Prisma. Supabase provides authentication and is
the database service used by the documented local setup. Redis is optional in
the backend configuration and supports features such as shared realtime
fan-out and caching when configured.

## Running the applications

The root `npm run dev` command starts the backend API on port `3000` and the
web app on port `3001`. It does **not** start the Expo clients; start those
from their own directories using their Expo scripts.

The root `npm run setup` command prepares `web/.env.local` from the root `.env`
for the web app. Use `.env.example` as the template for local configuration,
and do not commit real credentials.

## Repository map

```text
backend/   Fastify API, Prisma schema, seeds, and migrations
web/       Next.js browser application
mobile/    Expo handheld application
tab/       Expo tablet application
docs/      Architecture, deployment, developer, resilience, and scalability docs
```

For local setup and commands, see [README.md](../README.md). For system
boundaries and data/realtime flows, see [ARCHITECTURE.md](./ARCHITECTURE.md).
The longer [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md) contains implementation
and API details.
