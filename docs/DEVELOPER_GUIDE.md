# Restaurant OS — Complete Developer Documentation

> **Multi-tenant Restaurant Management Platform**
> A production-grade restaurant management system with web admin dashboard, mobile staff app, and tablet kitchen display system.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture & System Design](#2-architecture--system-design)
3. [Technology Stack](#3-technology-stack)
4. [Project Structure](#4-project-structure)
5. [Backend Deep Dive](#5-backend-deep-dive)
6. [Database Schema Reference](#6-database-schema-reference)
7. [API Reference (All Endpoints)](#7-api-reference-all-endpoints)
8. [Web Frontend Deep Dive](#8-web-frontend-deep-dive)
9. [Mobile App Deep Dive](#9-mobile-app-deep-dive)
10. [Tablet App Deep Dive](#10-tablet-app-deep-dive)
11. [Authentication & Authorization](#11-authentication--authorization)
12. [DevOps & Infrastructure](#12-devops--infrastructure)
13. [Testing](#13-testing)
14. [Environment Configuration](#14-environment-configuration)
15. [How to Extend & Upgrade](#15-how-to-extend--upgrade)

---

## 1. Project Overview

Restaurant OS is a **production-grade, multi-tenant restaurant management platform** consisting of four interconnected applications:

| Application | Purpose | Users |
|---|---|---|
| **Backend API** | REST + WebSocket server | All clients |
| **Web Dashboard** | Full admin control panel | Owners, Managers, Staff |
| **Mobile App** | Handheld app for floor staff | Waiters, Kitchen, Managers |
| **Tablet App** | Kitchen display + manager dashboard | Kitchen, Managers, Owners |

### Core Capabilities

- **POS & Orders** — Full order lifecycle: pending → confirmed → preparing → ready → delivered → paid. Kitchen display system (KDS), table tracking, multi-item batches
- **Inventory Engine** — Two-layer raw→usable system. Every order deducts stock atomically with SERIALIZABLE transactions. Cancellation restores from immutable snapshot
- **Recipes** — Menu items linked to ingredient recipes; raw batches processed into net inventory before deduction
- **Financial Ledger** — Append-only double-entry ledger. Every revenue event, purchase, salary payment, and closing adjustment recorded immutably
- **Realtime Sync** — Socket.io with Redis pub/sub adapter — instant invalidation signals across all clients
- **Staff & Payroll** — Staff records, salary schedules, overdue alerts via cron, email notifications
- **Daily Closing** — Inventory reconciliation, cash closing, opening/closing balance tracking
- **Tables** — Table layout, status tracking, billing by table
- **Notifications** — In-app notification feed for staff
- **Audit Logs** — Immutable audit trail of sensitive operations
- **AI Reports** — 30-day financial + inventory reports with optional Claude/Gemini narrative insights. Redis-backed cache with in-flight coalescing
- **Multi-tenant** — Each restaurant fully isolated. Role-based access: owner, manager, waiter, kitchen

---

## 2. Architecture & System Design

```mermaid
graph TB
    subgraph Clients
        WEB["Web Dashboard<br/>(Next.js)"]
        MOB["Mobile App<br/>(Expo SDK 52)"]
        TAB["Tablet App<br/>(Expo SDK 52)"]
    end

    subgraph Infrastructure
        CADDY["Caddy<br/>(Reverse Proxy + TLS)"]
        PROM["Prometheus"]
        GRAF["Grafana"]
    end

    subgraph Backend
        API["Fastify v5 API<br/>Port 3000"]
        SOCKET["Socket.io Server"]
        WORKERS["BullMQ Workers"]
        CRON["Cron Jobs"]
    end

    subgraph Database
        PG["PostgreSQL 16"]
        REDIS["Redis 7 (optional)"]
    end

    subgraph Auth
        SUPABASE["Supabase Auth<br/>(ES256 JWT + JWKS)"]
    end

    WEB -->|HTTPS| CADDY
    MOB -->|HTTP/S + Socket.io| API
    TAB -->|HTTP/S + Socket.io| API
    CADDY -->|/api/*| API
    CADDY -->|/*| WEB
    API --> PG
    API --> REDIS
    API --> SUPABASE
    SOCKET --> REDIS
    WORKERS --> REDIS
    PROM --> API
    PROM --> GRAF
```

### Design Patterns Used

| Pattern | Where Applied |
|---|---|
| **MVC** | Backend: Domain modules (orders, inventory, etc.) with routes, controllers, services |
| **Service Layer** | Complex business logic in `services/` (reports, analytics, subscriptions, inventory, dashboard) |
| **Repository Pattern** | Prisma ORM abstracts data access with type-safe queries |
| **Middleware Pipeline** | Fastify hooks and middleware: auth, validation, error handling |
| **Context + Provider** | React Context API for auth, restaurant, and socket state in web & mobile |
| **Centralized Error Handling** | Custom error classes + global error handler in Fastify |
| **Query Builder** | Prisma query builder for filtering, sorting, pagination |
| **Interceptor Pattern** | Axios request/response interceptors for auth tokens and 401 handling |
| **Event-Driven** | Socket.io events for realtime updates across clients |
| **Background Jobs** | BullMQ workers for email delivery and report pre-warming |
| **Distributed Locks** | Redis-based locks for cron job deduplication |

---

## 3. Technology Stack

### Backend

| Component | Technology | Version |
|---|---|---|
| Runtime | Node.js | 22+ |
| Framework | Fastify | 5.2.0 |
| Database | PostgreSQL | 16+ |
| ORM | Prisma | 5.22.0 |
| Auth Provider | Supabase Auth | ES256 JWT + JWKS |
| Token Validation | jose + jwks-rsa | 6.2.3, 4.0.1 |
| Validation | Zod | 3.23.8 |
| Email | Nodemailer | 8.0.7 |
| Realtime | Socket.io | 4.8.3 |
| Redis Adapter | @socket.io/redis-adapter | 8.3.0 |
| Redis Client | ioredis | 5.10.1 |
| Background Jobs | BullMQ | 5.76.6 |
| Cron Jobs | node-cron | 3.0.3 |
| Metrics | prom-client | 15.1.3 |
| Security | @fastify/helmet, @fastify/cors, @fastify/rate-limit | — |
| Compression | @fastify/compress | — |
| Process Mgr | tsx watch (dev) | — |
| Testing | Vitest | — |
| Linting | ESLint | — |
| TypeScript | TypeScript | 5.7.0 |

### Web Frontend

| Component | Technology | Version |
|---|---|---|
| Framework | Next.js | 9.3.3 (App Router) |
| React | React | 19.2.4 |
| Routing | Next.js App Router | — |
| HTTP Client | Axios | — |
| Auth | Supabase JS SDK | 2.105.1 |
| State Management | React Query (TanStack Query) | 5.100.1 |
| Realtime | Socket.io Client | 4.8.3 |
| Notifications | Sonner | 2.0.7 |
| Date Utilities | date-fns | 4.1.0 |
| Styling | Tailwind CSS v4 | — |
| TypeScript | TypeScript | 5.x |

### Mobile App

| Component | Technology | Version |
|---|---|---|
| Framework | React Native | 0.76.5 |
| Platform | Expo | SDK 52.0.11 |
| Navigation | Expo Router | 4.0.9 |
| HTTP Client | Axios | — |
| Auth | Supabase JS SDK | 2.46.1 |
| State Management | React Query (TanStack Query) | 5.62.2 |
| Realtime | Socket.io Client | 4.8.3 |
| Storage | AsyncStorage | 2.1.0 |
| Secure Storage | expo-secure-store | 14.0.0 |
| TypeScript | TypeScript | 5.3.3 |

### Tablet App

| Component | Technology | Version |
|---|---|---|
| Framework | React Native | 0.76.5 |
| Platform | Expo | SDK 52.0.11 |
| Navigation | Expo Router | 4.0.9 |
| HTTP Client | Axios | — |
| Auth | Supabase JS SDK | 2.46.1 |
| State Management | React Query (TanStack Query) | 5.62.2 |
| Realtime | Socket.io Client | 4.8.3 |
| TypeScript | TypeScript | 5.3.3 |

### Infrastructure

| Component | Technology |
|---|---|
| Containerization | Docker + Docker Compose |
| Reverse Proxy / TLS | Caddy 2 |
| CI/CD | GitHub Actions + Trivy |
| Monitoring | Prometheus + Grafana + cAdvisor + Node Exporter |
| Load Testing | k6 |
| Cache / Locks / Queues | Redis 7 (optional) |

---

## 4. Project Structure

```
Restaurant-management-system/
│
├── backend/                    # Fastify v5 API server
│   ├── prisma/                 # Schema, migrations, seed
│   │   ├── schema.prisma       # Prisma schema definition
│   │   ├── migrations/         # Database migrations
│   │   └── seed.ts             # Demo data seed script
│   ├── src/
│   │   ├── server.ts           # Entry point (DB connect, listen)
│   │   ├── orders/             # Order lifecycle + inventory deduction
│   │   ├── inventory/          # Raw + processed inventory engine
│   │   ├── recipes/            # Menu item → ingredient mappings
│   │   ├── reports/            # Analytics, AI narrative, cache
│   │   ├── closing/            # Daily closing + reconciliation
│   │   ├── staff/              # Staff records + salary alerts
│   │   ├── tables/             # Table management
│   │   ├── menu/               # Menu CRUD
│   │   ├── notifications/     # In-app notifications
│   │   ├── audit/              # Audit log
│   │   ├── workers/            # BullMQ email + report workers
│   │   ├── lib/                # Redis, distributed locks, metrics, queue
│   │   └── common/             # Auth, error handling, ledger, cron
│   ├── Dockerfile              # Production Docker image
│   └── package.json
│
├── web/                        # Next.js web dashboard (App Router)
│   ├── src/
│   │   ├── app/                # Route pages (POS, inventory, reports, …)
│   │   ├── context/            # Auth, restaurant, socket providers
│   │   ├── hooks/              # React Query + realtime sync hooks
│   │   └── components/         # UI, POS, layout
│   ├── Dockerfile
│   └── package.json
│
├── mobile/                     # Expo SDK 52 — waiter handheld app
│   ├── app/                    # Expo Router pages
│   │   ├── (auth)/             # Login screens
│   │   ├── (tabs)/             # Main tab navigation
│   │   └── _layout.tsx         # Root layout
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   ├── context/            # Auth, restaurant context
│   │   └── services/           # API layer
│   └── package.json
│
├── tab/                        # Expo SDK 52 — kitchen tablet app
│   ├── app/                    # Expo Router pages
│   │   ├── kds/                # Kitchen display system
│   │   ├── dashboard/          # Manager dashboard
│   │   └── _layout.tsx         # Root layout
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   └── services/           # API layer
│   └── package.json
│
├── api-tests/                  # Vitest integration tests
├── load-tests/                 # k6 load test scenarios
├── monitoring/                 # Prometheus + Grafana config + dashboard
├── docs/                       # Architecture, deployment, resilience guides
├── .github/workflows/          # CI/CD
├── docker-compose.yml          # Local dev (Postgres + Redis + API + Web)
├── docker-compose.staging.yml  # Staging / production
├── docker-compose.monitoring.yml   # Monitoring stack
├── Caddyfile                   # Reverse proxy config
├── Makefile                    # Operational shortcuts
└── README.md
```

---

## 5. Backend Deep Dive

### 5.1 Entry Points

#### [server.ts](backend/src/server.ts)

The application entry point:

1. Loads `.env` via `dotenv`
2. Initializes Prisma client and connects to PostgreSQL
3. Creates Fastify instance with configuration
4. Registers plugins (helmet, cors, rate-limit, compression)
5. Registers all route modules
6. Sets up Socket.io server with optional Redis adapter
7. Initializes BullMQ workers for background jobs
8. Starts cron jobs for salary alerts and other scheduled tasks
9. Listens on `process.env.PORT` (default `3000`)
10. Registers graceful shutdown handlers

### 5.2 Domain Modules

The backend is organized by domain modules, each containing:
- Routes (Fastify route definitions)
- Controllers (Request handlers)
- Services (Business logic)
- Validation schemas (Zod)

| Module | Purpose |
|---|---|
| **orders** | Order lifecycle, inventory deduction, status updates |
| **inventory** | Raw/usable inventory management, stock adjustments |
| **recipes** | Menu item to ingredient mappings |
| **reports** | Analytics, AI narrative generation, caching |
| **closing** | Daily closing, reconciliation, cash management |
| **staff** | Staff records, salary schedules, alerts |
| **tables** | Table management, status tracking |
| **menu** | Menu CRUD, categories, availability |
| **notifications** | In-app notification feed |
| **audit** | Immutable audit trail |

### 5.3 Common Libraries

| Library | Purpose |
|---|---|
| **common/auth** | Supabase JWT verification via JWKS, role-based authorization |
| **common/errors** | Custom error classes (AppError, ValidationError) |
| **common/ledger** | Double-entry financial ledger operations |
| **common/cron** | Cron job management with distributed locks |
| **lib/redis** | Redis client initialization, connection management |
| **lib/locks** | Distributed lock implementation using Redis |
| **lib/metrics** | Prometheus metrics collection |
| **lib/queue** | BullMQ queue setup and management |

### 5.4 Key Services

| Service | Functions | Key Logic |
|---|---|---|
| **Inventory Service** | Raw→usable conversion, stock deduction, snapshot-based restore | SERIALIZABLE transactions for atomic stock operations. Cancellation restores from immutable snapshot. |
| **Report Service** | Generate reports, AI narrative, caching | Redis-backed cache with in-flight coalescing. Optional Claude/Gemini integration for narrative insights. |
| **Email Service** | Send emails via SMTP | Nodemailer with SMTP config. Queued via BullMQ for background processing. |
| **Salary Service** | Calculate salaries, send overdue alerts | Cron-based checks for overdue salary payments. Email notifications. |
| **Ledger Service** | Record financial transactions | Append-only double-entry ledger. Immutable transaction records. |

### 5.5 Background Workers

| Worker | Purpose |
|---|---|
| **Email Worker** | Processes email queue from BullMQ |
| **Report Worker** | Pre-warms reports, handles AI narrative generation |

Workers gracefully fall back to inline execution when Redis is unavailable.

### 5.6 Realtime (Socket.io)

- **Rooms**: Clients join restaurant-specific rooms (`restaurant:{id}`)
- **Events**: `order:created`, `order:updated`, `table:updated`, `inventory:alert`
- **Redis Adapter**: Enables horizontal scaling across multiple backend instances
- **Graceful Degradation**: Falls back to memory adapter if Redis unavailable

### 5.7 Database (Prisma)

- **ORM**: Prisma v5 with PostgreSQL 16
- **Migrations**: Version-controlled schema changes in `prisma/migrations/`
- **Seed**: Demo data script (`prisma/seed.ts`) creates "Spice Garden" restaurant
- **Studio**: `npm run db:studio` for database GUI

### 5.8 Validation

- **Schema Validation**: Zod schemas for type-safe validation
- **Request Validation**: Fastify hooks validate incoming requests against Zod schemas
- **Response Validation**: Typed responses using TypeScript interfaces

---

## 6. Database Schema Reference

### Entity Relationship Diagram

```mermaid
erDiagram
    RESTAURANT ||--o{ STAFF : employs
    RESTAURANT ||--o{ MENU_CATEGORY : has
    RESTAURANT ||--o{ MENU_ITEM : offers
    RESTAURANT ||--o{ TABLE : contains
    RESTAURANT ||--o{ ORDER : receives
    RESTAURANT ||--o{ INVENTORY_ITEM : tracks
    RESTAURANT ||--o{ RECIPE : defines
    RESTAURANT ||--o{ LEDGER_ENTRY : records
    RESTAURANT ||--o{ DAILY_CLOSING : performs
    RESTAURANT ||--o{ NOTIFICATION : sends
    RESTAURANT ||--o{ AUDIT_LOG : tracks
    MENU_CATEGORY ||--o{ MENU_ITEM : groups
    MENU_ITEM ||--o{ RECIPE : has
    RECIPE ||--o{ RECIPE_ITEM : contains
    RECIPE_ITEM }o--|| INVENTORY_ITEM : references
    TABLE ||--o| ORDER : "current order"
    ORDER }o--|| TABLE : "dine-in at"
    ORDER }o--|| STAFF : "created by"
    ORDER ||--o{ ORDER_ITEM : contains
    ORDER_ITEM }o--|| MENU_ITEM : references
```

### Complete Schema Definitions

#### Restaurant
```prisma
model Restaurant {
  id           String   @id @default(uuid())
  name         String
  address      String?
  phone        String?
  email        String?
  currency     String   @default("USD")
  taxRate      Decimal  @default(0.05) @db.Decimal(5, 4)
  taxInclusive Boolean  @default(false)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  users     RestaurantUser[]
  menuItems MenuItem[]
  orders    Order[]
  tables    Table[]
}
```

#### User (Supabase Auth)
```prisma
model User {
  id        String   @id // Supabase Auth UUID
  email     String   @unique
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  restaurants   RestaurantUser[]
  notifications Notification[]
}
```

#### RestaurantUser (User-Restaurant mapping with role)
```prisma
model RestaurantUser {
  id           String   @id @default(uuid())
  restaurantId String
  userId       String
  role         UserRole // enum: owner, manager, waiter, kitchen
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  restaurant Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([restaurantId, userId])
}
```

#### MenuItem
```prisma
model MenuItem {
  id           String   @id @default(uuid())
  restaurantId String
  name         String
  description  String?
  price        Decimal  @db.Decimal(10, 2)
  category     String?
  tag          FoodTag  @default(veg) // enum: veg, nonveg, vegan
  isAvailable  Boolean  @default(true)
  isDeleted    Boolean  @default(false)
  sortOrder    Int      @default(0)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  restaurant Restaurant  @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  orderItems OrderItem[]
  recipes    Recipe[]
}
```

#### Table
```prisma
model Table {
  id           String   @id @default(uuid())
  restaurantId String
  name         String
  capacity     Int      @default(2)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)

  @@unique([restaurantId, name])
}
```

#### Order
```prisma
model Order {
  id              String        @id @default(uuid())
  restaurantId    String
  tableNumber     String?
  status          OrderStatus   @default(pending) // enum: pending, confirmed, preparing, ready, delivered, cancelled
  paymentStatus   PaymentStatus @default(unpaid) // enum: unpaid, paid, refunded
  subtotal        Decimal       @db.Decimal(10, 2)
  tax             Decimal       @default(0) @db.Decimal(10, 2)
  total           Decimal       @db.Decimal(10, 2)
  notes           String?
  createdBy       String
  idempotencyKey  String?       @unique
  paidAt          DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  restaurant      Restaurant            @relation(fields: [restaurantId], references: [id], onDelete: Restrict)
  items           OrderItem[]
  batches         OrderBatch[]
  inventoryUsages OrderInventoryUsage[]
}
```

#### OrderItem (immutable snapshot)
```prisma
model OrderItem {
  id           String   @id @default(uuid())
  orderId      String
  orderBatchId String?
  menuItemId   String
  restaurantId String
  name         String   // snapshot
  unitPrice    Decimal  @db.Decimal(10, 2) // snapshot
  quantity     Int
  subtotal     Decimal  @db.Decimal(10, 2)
  notes        String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  order    Order       @relation(fields: [orderId], references: [id], onDelete: Cascade)
  batch    OrderBatch? @relation(fields: [orderBatchId], references: [id])
  menuItem MenuItem    @relation(fields: [menuItemId], references: [id], onDelete: Restrict)
}
```

#### InventoryItem
```prisma
model InventoryItem {
  id           String        @id @default(uuid())
  restaurantId String
  name         String
  unit         InventoryUnit // enum: kg, gm, litre, ml, pcs
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  rawBatches            InventoryBatch[]
  netInventory          NetInventory[]
  processingLogsAsInput ProcessingLog[]
  wastageLogs           WastageLog[]
  adjustments           InventoryAdjustment[]
  recipes               Recipe[]
  dailyClosings         DailyClosing[]
  orderUsages           OrderInventoryUsage[]

  @@unique([restaurantId, name])
}
```

#### InventoryBatch (raw inventory)
```prisma
model InventoryBatch {
  id                   String   @id @default(uuid())
  restaurantId         String
  itemId               String
  quantityPurchased    Decimal  @db.Decimal(12, 4)
  quantityRemaining    Decimal  @default(0) @db.Decimal(12, 4)
  purchasePricePerUnit Decimal  @db.Decimal(10, 4)
  totalCost            Decimal  @db.Decimal(12, 2)
  supplierName         String?
  purchaseDate         DateTime
  idempotencyKey       String?  @unique
  createdAt            DateTime @default(now())

  item           InventoryItem  @relation(fields: [itemId], references: [id], onDelete: Restrict)
  processingLogs ProcessingLog[]
}
```

#### NetInventory (usable stock)
```prisma
model NetInventory {
  id                String   @id @default(uuid())
  restaurantId      String
  itemId            String
  quantityAvailable Decimal  @default(0) @db.Decimal(12, 4)
  updatedAt         DateTime @updatedAt

  item InventoryItem @relation(fields: [itemId], references: [id], onDelete: Restrict)

  @@unique([restaurantId, itemId])
}
```

#### Recipe (menu item → ingredient mapping)
```prisma
model Recipe {
  id                      String   @id @default(uuid())
  restaurantId            String
  menuItemId              String
  inventoryItemId         String
  quantityRequiredPerUnit Decimal  @db.Decimal(12, 4)
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt

  menuItem      MenuItem      @relation(fields: [menuItemId], references: [id], onDelete: Cascade)
  inventoryItem InventoryItem @relation(fields: [inventoryItemId], references: [id], onDelete: Restrict)

  @@unique([restaurantId, menuItemId, inventoryItemId])
}
```

#### Staff
```prisma
model Staff {
  id           String    @id @default(uuid())
  restaurantId String
  name         String
  email        String
  role         StaffRole // enum: kitchen_staff, management_staff, customer_service_staff, security_personnel, cleaning_staff
  joiningDate  DateTime  @db.Date
  baseSalary   Decimal   @db.Decimal(12, 2)
  salaryDueDay Int       // 1–31
  isActive     Boolean   @default(true)
  deletedAt    DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  salaryRecords SalaryRecord[]

  @@unique([restaurantId, email])
}
```

#### SalaryRecord
```prisma
model SalaryRecord {
  id           String       @id @default(uuid())
  restaurantId String
  staffId      String
  salaryMonth  String       // YYYY-MM
  staffName    String?
  staffEmail   String?
  staffRole    StaffRole?
  baseAmount   Decimal      @db.Decimal(12, 2)
  adjustments  Json         @default("[]")
  finalAmount  Decimal      @db.Decimal(12, 2)
  dueDate      DateTime     @db.Date
  status       SalaryStatus @default(pending) // enum: pending, paid
  paidAt       DateTime?
  paidBy       String?
  feedback     String?
  operationId  String
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  staff Staff @relation(fields: [staffId], references: [id], onDelete: Cascade)

  @@unique([staffId, salaryMonth])
}
```

#### DailyClosing
```prisma
model DailyClosing {
  id                String   @id @default(uuid())
  restaurantId      String
  itemId            String
  closingSessionId  String?
  closingDate       DateTime @db.Date
  expectedQuantity  Decimal  @db.Decimal(12, 4)
  actualQuantity    Decimal  @db.Decimal(12, 4)
  varianceQuantity  Decimal  @db.Decimal(12, 4)
  variancePercent   Decimal  @default(0) @db.Decimal(7, 4)
  varianceNote      String?
  recordedBy        String
  adjustmentApplied Boolean  @default(false)
  createdAt         DateTime @default(now())

  item           InventoryItem   @relation(fields: [itemId], references: [id], onDelete: Restrict)
  closingSession ClosingSession? @relation(fields: [closingSessionId], references: [id])

  @@unique([restaurantId, itemId, closingDate])
}
```

#### FinancialLedger
```prisma
model FinancialLedger {
  id            String          @id @default(uuid())
  restaurantId  String
  type          LedgerType     // enum: ORDER_REVENUE, INVENTORY_PURCHASE, SALARY_PAYMENT, REFUND, etc.
  direction     LedgerDirection // enum: IN, OUT, NEUTRAL
  amount        Decimal         @db.Decimal(12, 2)
  description   String
  referenceId   String
  referenceType String
  performedBy   String
  metadata      Json
  createdAt     DateTime        @default(now())
}
```

#### AuditLog
```prisma
model AuditLog {
  id           String          @id @default(uuid())
  restaurantId String
  actionType   AuditActionType // enum: ORDER_CREATED, ORDER_CANCELLED, RAW_INVENTORY_ADDED, etc.
  entityType   String
  entityId     String
  performedBy  String
  operationId  String // groups all rows from one logical operation
  metadata     Json
  createdAt    DateTime        @default(now())
}
```

#### Notification
```prisma
model Notification {
  id           String           @id @default(uuid())
  userId       String
  restaurantId String
  title        String
  message      String
  type         NotificationType // enum: salary_due, salary_overdue, salary_paid
  isRead       Boolean          @default(false)
  createdAt    DateTime         @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

---

## 7. API Reference (All Endpoints)

> All endpoints are REST APIs served by Fastify. Protected routes require Supabase JWT authentication via `Authorization: Bearer <JWT>` header.

### 7.1 Health Check

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | ❌ | Returns `{ status: 'ok', timestamp, uptime, environment, database: 'connected' }` |
| `GET` | `/metrics` | ❌ | Prometheus metrics endpoint |

### 7.2 Authentication

Authentication is handled by Supabase Auth. The backend validates JWT tokens via JWKS.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/auth/me` | ✅ | Get current user profile and restaurant memberships |

### 7.3 Restaurants

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants` | ✅ | owner, manager | Get user's restaurants |
| `GET` | `/restaurants/:id` | ✅ | owner, manager | Get single restaurant |
| `PUT` | `/restaurants/:id` | ✅ | owner | Update restaurant |

### 7.4 Menu Items

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/menu` | ✅ | all | List menu items |
| `POST` | `/restaurants/:rid/menu` | ✅ | owner, manager | Create menu item |
| `GET` | `/restaurants/:rid/menu/:id` | ✅ | all | Get single item |
| `PUT` | `/restaurants/:rid/menu/:id` | ✅ | owner, manager | Update item |
| `DELETE` | `/restaurants/:rid/menu/:id` | ✅ | owner, manager | Soft delete item |
| `PATCH` | `/restaurants/:rid/menu/:id/availability` | ✅ | owner, manager | Toggle availability |

### 7.5 Orders

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/orders` | ✅ | all | List orders (with filter/pagination) |
| `POST` | `/restaurants/:rid/orders` | ✅ | all | Create order (idempotent) |
| `GET` | `/restaurants/:rid/orders/active` | ✅ | all | Get active orders |
| `GET` | `/restaurants/:rid/orders/:id` | ✅ | all | Get single order |
| `PATCH` | `/restaurants/:rid/orders/:id/status` | ✅ | all | Update order status |
| `PATCH` | `/restaurants/:rid/orders/:id/payment` | ✅ | all | Update payment status |
| `DELETE` | `/restaurants/:rid/orders/:id` | ✅ | owner, manager | Cancel order |

### 7.6 Tables

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/tables` | ✅ | all | List tables |
| `POST` | `/restaurants/:rid/tables` | ✅ | owner, manager | Create table |
| `GET` | `/restaurants/:rid/tables/:id` | ✅ | all | Get table |
| `PUT` | `/restaurants/:rid/tables/:id` | ✅ | owner, manager | Update table |
| `DELETE` | `/restaurants/:rid/tables/:id` | ✅ | owner, manager | Delete table |

### 7.7 Inventory

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/inventory/items` | ✅ | owner, manager | List inventory items |
| `POST` | `/restaurants/:rid/inventory/batches` | ✅ | owner, manager | Add raw inventory batch |
| `POST` | `/restaurants/:rid/inventory/process` | ✅ | owner, manager | Process raw→usable inventory |
| `POST` | `/restaurants/:rid/inventory/adjust` | ✅ | owner, manager | Manual stock adjustment |
| `GET` | `/restaurants/:rid/inventory/net` | ✅ | owner, manager | Get net inventory levels |
| `GET` | `/restaurants/:rid/inventory/recipes` | ✅ | owner, manager | Get recipes for menu items |
| `POST` | `/restaurants/:rid/inventory/recipes` | ✅ | owner, manager | Create/update recipe |

### 7.8 Staff & Salary

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/staff` | ✅ | owner, manager | List staff |
| `POST` | `/restaurants/:rid/staff` | ✅ | owner | Create staff member |
| `GET` | `/restaurants/:rid/staff/:id` | ✅ | owner, manager | Get staff member |
| `PUT` | `/restaurants/:rid/staff/:id` | ✅ | owner | Update staff member |
| `DELETE` | `/restaurants/:rid/staff/:id` | ✅ | owner | Soft delete staff member |
| `GET` | `/restaurants/:rid/salaries` | ✅ | owner, manager | List salary records |
| `GET` | `/restaurants/:rid/salaries/:month` | ✅ | owner, manager | Get salary records for month |
| `POST` | `/restaurants/:rid/salaries/:id/adjust` | ✅ | owner | Add salary adjustment |
| `POST` | `/restaurants/:rid/salaries/:id/pay` | ✅ | owner | Mark salary as paid |

### 7.9 Daily Closing

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/closing/sessions` | ✅ | owner, manager | List closing sessions |
| `POST` | `/restaurants/:rid/closing/sessions` | ✅ | owner, manager | Create closing session |
| `GET` | `/restaurants/:rid/closing/sessions/:date` | ✅ | owner, manager | Get closing session for date |
| `POST` | `/restaurants/:rid/closing/sessions/:id/finalize` | ✅ | owner, manager | Finalize closing session |

### 7.10 Reports & Analytics

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/restaurants/:rid/reports/30-day` | ✅ | Generate 30-day financial + inventory report |
| `GET` | `/restaurants/:rid/reports/30-day/narrative` | ✅ | Get AI narrative for report (optional) |
| `GET` | `/restaurants/:rid/analytics/overview` | ✅ | Analytics overview metrics |

### 7.11 Notifications

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/notifications` | ✅ | Get user's notifications |
| `PATCH` | `/notifications/:id/read` | ✅ | Mark notification as read |

### 7.12 Audit Logs

| Method | Endpoint | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/restaurants/:rid/audit` | ✅ | owner, manager | Query audit logs |

---

## 8. Web Frontend Deep Dive

### 8.1 App Structure & Routing

The web app uses **Next.js 9.3.3 with App Router**:

```mermaid
graph TD
    A["app/layout.tsx"] --> B["AuthProvider"]
    B --> C["RestaurantProvider"]
    C --> D["SocketProvider"]
    D --> E["Children"]
    E --> F["app/page.tsx - Dashboard"]
    E --> G["app/orders/page.tsx"]
    E --> H["app/menu/page.tsx"]
    E --> I["app/inventory/page.tsx"]
    E --> J["app/tables/page.tsx"]
    E --> K["app/staff/page.tsx"]
    E --> L["app/reports/page.tsx"]
    E --> M["app/closing/page.tsx"]
```

### 8.2 Design System

The web app uses **Tailwind CSS v4** for styling:

- **Primary Color**: Orange accent (`#FF6B35`)
- **Dark Theme**: Dark backgrounds with high contrast text
- **Components**: Custom UI components in `src/components/`
- **Responsive**: Mobile-first responsive design

### 8.3 State Management

**Auth Provider** (`src/context/AuthContext.tsx`):
- Manages Supabase auth session
- Handles login/logout via Supabase client
- Manages restaurant selection for multi-restaurant users
- Persists session using Supabase SSR

**Restaurant Provider** (`src/context/RestaurantContext.tsx`):
- Manages current restaurant state
- Provides restaurant data to all components
- Handles restaurant switching

**Socket Provider** (`src/context/SocketContext.tsx`):
- Manages Socket.io connection
- Joins restaurant-specific room
- Provides realtime event callbacks

**React Query** (TanStack Query):
- Server state management for API data
- Automatic caching and refetching
- Optimistic updates for mutations

### 8.4 Custom Hooks

**`useRestaurant()`** — Access current restaurant context

**`useSocket()`** — Access Socket.io connection and events

**`useApi()`** — Generic API hook with React Query

### 8.5 Pages Overview

| Page | Key Features |
|---|---|
| **Dashboard** | Stat cards, revenue chart, recent orders, popular items. Realtime updates via Socket.io. |
| **POS (Take Order)** | Table selection, menu browsing, cart management, order creation with idempotency. |
| **KDS (Kitchen Display)** | Realtime order display, status updates, batch management. |
| **Bill Tables** | Table billing, payment processing, receipt generation. |
| **Menu** | Menu item CRUD, categories, availability toggles, recipe management. |
| **Inventory** | Raw inventory management, processing, net inventory, stock adjustments, recipes. |
| **Tables** | Table management, status tracking, layout view. |
| **Staff** | Staff records, salary management, role assignments. |
| **Salary** | Salary records, adjustments, payment tracking, overdue alerts. |
| **Daily Closing** | Inventory reconciliation, cash closing, variance tracking. |
| **Reports** | 30-day financial + inventory reports, AI narrative insights. |
| **Audit Logs** | Immutable audit trail viewer with filtering. |
| **Notifications** | In-app notification feed. |

### 8.6 Docker (Web)

**Production**: Multi-stage build — Next.js build → Node.js server running on port 3001.

**Staging**: Same approach with environment-specific configuration.

---

## 9. Mobile App Deep Dive

### 9.1 App Architecture

The mobile app uses **Expo SDK 52 with Expo Router v4**:

```mermaid
graph TD
    A["app/_layout.tsx"] --> B["AuthProvider"]
    B --> C["RestaurantProvider"]
    C --> D["SocketProvider"]
    D --> E["(auth) group"]
    D --> F["(tabs) group"]
    E --> G["app/(auth)/login"]
    F --> H["app/(tabs)/index - Dashboard"]
    F --> I["app/(tabs)/orders"]
    F --> J["app/(tabs)/menu"]
    F --> K["app/(tabs)/tables"]
    F --> L["app/(tabs)/profile"]
```

### 9.2 Design System

- **Primary**: `#FF6B35` (orange) — consistent with web
- **Dark background**: `#0A0A0A`
- **Card background**: `#1A1A1A`
- **Spacing**: Consistent spacing scale
- **Typography**: System fonts with readable sizes

### 9.3 Context Providers

**Auth Provider**: Supabase auth via `@supabase/supabase-js`. Session persistence with `expo-secure-store`.

**Restaurant Provider**: Manages current restaurant state and data fetching.

**Socket Provider**: Socket.io client for realtime updates.

### 9.4 Screens

| Screen | Purpose |
|---|---|
| **Login** | Supabase email/password login. Restaurant selection for multi-restaurant users. |
| **Dashboard** | Summary cards, recent orders, popular items. Pull-to-refresh. |
| **Orders** | Order list with status filters. Order details view. Status update actions. |
| **Menu** | Menu browsing, category filter, item details. |
| **Tables** | Table grid with status indicators. Table selection for orders. |
| **Profile** | User profile, restaurant info, logout. |

### 9.5 API Service

- Base URL: Configured via `EXPO_PUBLIC_API_URL` environment variable
- Axios instance with Supabase auth token interceptor
- React Query for data fetching and caching
- Socket.io client for realtime updates

> [!NOTE]
> Set `EXPO_PUBLIC_API_URL` to your backend URL. For physical device testing, use your machine's LAN IP.

---

## 10. Tablet App Deep Dive

### 10.1 Purpose

The tablet app is a **kitchen display system (KDS) and manager dashboard**. It is deployed on tablets in the kitchen and manager's office.

### 10.2 Flow

```mermaid
graph LR
    A["Login"] --> B["KDS Board"]
    A --> C["Manager Dashboard"]
    B --> D["Order Cards"]
    B --> E["Status Updates"]
    C --> F["Analytics"]
    C --> G["Billing"]
```

### 10.3 Configuration

- Base URL: Configured via `EXPO_PUBLIC_API_URL` environment variable
- Supabase auth for login
- Restaurant selection for multi-restaurant users

### 10.4 Key Features

- **KDS Board**: Realtime order display with status cards
- **Order Management**: Status updates, item-level status tracking
- **Batch Management**: Group orders for kitchen efficiency
- **Manager Dashboard**: Revenue overview, order stats, table status
- **Billing**: Table billing, payment processing
- **Realtime Updates**: Socket.io for instant order status changes
- **Landscape Optimization**: Designed for tablet landscape orientation

---

## 11. Authentication & Authorization

### 11.1 Authentication Flow

```mermaid
sequenceDiagram
    participant Client as Web/Mobile Client
    participant Supabase as Supabase Auth
    participant Backend as Fastify API
    participant DB as PostgreSQL

    Note over Client,DB: User Registration
    Client->>Supabase: signUp(email, password)
    Supabase-->>Client: User + Session
    Client->>Backend: Create restaurant via API
    Backend->>DB: Create Restaurant + RestaurantUser mapping
    Backend-->>Client: Success

    Note over Client,DB: User Login
    Client->>Supabase: signIn(email, password)
    Supabase-->>Client: Session + Access Token (JWT)
    Client->>Backend: API call with Authorization: Bearer <JWT>
    Backend->>Supabase: Verify JWT via JWKS endpoint
    Supabase-->>Backend: Token valid + user claims
    Backend->>DB: Query RestaurantUser by userId
    Backend->>Backend: Attach req.user + req.restaurantRole
    Backend-->>Client: Response data

    Note over Client,DB: Authenticated API Call
    Client->>Backend: GET /api/... [Authorization: Bearer JWT]
    Backend->>Backend: Verify JWT signature via JWKS
    Backend->>Backend: Extract userId from token
    Backend->>DB: Get user's restaurant role
    Backend->>Backend: Check role-based authorization
    Backend-->>Client: Response data
```

### 11.2 Supabase JWT Payload

**Access Token (JWT)**:
```json
{
  "aud": "authenticated",
  "exp": 1234567890,
  "sub": "user_uuid",
  "email": "user@example.com",
  "role": "authenticated",
  "iat": 1234567890
}
```

- Signed by Supabase with ES256 algorithm
- Verified via JWKS endpoint (no secret key needed)
- Backend extracts `sub` (user UUID) to query restaurant role

### 11.3 Role-Based Access Control

| Role | Menu | Orders | Tables | Reports | Staff | Inventory | Closing |
|---|---|---|---|---|---|---|---|
| **owner** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full |
| **manager** | ✅ Full | ✅ Full | ✅ Full | ✅ View | ✅ Full (except delete) | ✅ Full | ✅ Full |
| **waiter** | ✅ View | ✅ Create/View/Update | ✅ View/Update status | ❌ | ❌ | ❌ | ❌ |
| **kitchen** | ❌ | ✅ View/Update item status | ❌ | ❌ | ❌ | ❌ | ❌ |

### 11.4 Multi-Tenant Isolation

- Each user can belong to multiple restaurants via `RestaurantUser` junction table
- Each restaurant has isolated data (restaurantId foreign key on all tables)
- Backend queries always filter by `restaurantId` from user's current selection
- Row-level security enforced at application level

---

## 12. DevOps & Infrastructure

### 12.1 Docker Compose Environments

#### Development (`docker-compose.yml`)

```
PostgreSQL (port 5432) ← Backend (port 3000) ← Web (port 3001)
Redis (port 6379) ← Backend (optional, for scaling)
```

- Source code mounted as volumes for hot-reload
- PostgreSQL with default credentials (dev only)
- Redis optional for multi-instance scaling
- Ideal for local development

**Start**: `make docker-up` or `docker compose up -d`

#### Staging (`docker-compose.staging.yml`)

```
                    ┌→ Backend (port 3000)
Caddy (80/443) ────┤
                    └→ Web (port 3001)
PostgreSQL (auth enabled) ← Backend
Redis (optional) ← Backend
```

- PostgreSQL with authentication enabled
- Caddy handles TLS and reverse proxy
- Redis for horizontal scaling (optional)
- Staging Dockerfiles used

**Start**: `make staging-up`

#### Monitoring (`docker-compose.monitoring.yml`)

```
Prometheus (9090) ← Node Exporter (9100) + cAdvisor (8080) + Backend (/metrics)
Grafana (3030) ← Prometheus
Alertmanager (9093) ← Prometheus
```

**Start**: `make monitoring-up`

### 12.2 Caddyfile (Reverse Proxy)

The [Caddyfile](Caddyfile) configures:

- **Automatic HTTPS** for your domain via Let's Encrypt
- `/api/*` → proxied to `backend:3000`
- `/health` → proxied to `backend:3000`
- `/metrics` → proxied to `backend:3000`
- All other requests → proxied to `web:3001` (Next.js)
- Gzip compression enabled
- Security headers
- JSON access logging

### 12.3 Makefile Targets

| Target | Command | Description |
|---|---|---|
| `make install` | Install deps for all projects | — |
| `make dev-backend` | `cd backend && npm run dev` | Run backend locally |
| `make dev-frontend` | `cd web && npm run dev` | Run web locally |
| `make db-migrate` | `cd backend && npx prisma migrate dev` | Apply migrations |
| `make db-seed` | `cd backend && npx prisma db seed` | Seed demo data |
| `make reset-demo` | Drop, migrate, and reseed | — |
| `make test` | Run integration tests | — |
| `make test-coverage` | Run tests with coverage | — |
| `make build` | Build backend + frontend | — |
| `make docker-up` | Start all Docker services | — |
| `make monitoring-up` | Start Prometheus + Grafana | — |
| `make staging-up` | Start staging environment | — |
| `make health` | Check backend health endpoint | — |
| `make metrics` | Preview Prometheus metrics | — |

### 12.4 CI/CD Pipeline

The GitHub Actions workflow at [.github/workflows/ci.yml](.github/workflows/ci.yml):

```mermaid
graph LR
    A["Push/PR to main or dev"] --> B["Backend typecheck + build"]
    A --> C["Frontend build"]
    A --> D["Migration validation"]
    A --> E["Integration tests + coverage"]
    A --> F["Docker build + smoke test + Trivy scan"]
    B --> F
    C --> F
    D --> F
    E --> F
```

**Jobs run on**: `ubuntu-latest`, Node.js 22

**Steps**:
1. Backend typecheck + build (tsc + Prisma codegen + npm audit)
2. Frontend build (Next.js build + npm audit)
3. Migration validation (applies all migrations to ephemeral Postgres)
4. Integration tests + coverage (Vitest + Prisma)
5. Docker build + smoke test + Trivy scan (builds images, hits /health, fails on CRITICAL CVEs)

### 12.5 Monitoring Stack

| Component | Port | Purpose |
|---|---|---|
| **Prometheus** | 9090 | Metrics collection (scrapes every 15s) |
| **Grafana** | 3030 | Dashboards and visualization |
| **Node Exporter** | 9100 | Host machine metrics (CPU, memory, disk) |
| **cAdvisor** | 8080 | Docker container metrics |
| **Alertmanager** | 9093 | Alert routing (email notifications) |

**Pre-built Grafana dashboard** includes panels for: HTTP requests, request rate, response time, error rate, CPU/memory usage, container metrics, Redis metrics (if enabled).

---

## 13. Testing

### 13.1 Integration Tests

The [api-tests/](api-tests/) directory contains Vitest integration tests:

| Suite | What it verifies |
|-------|------------------|
| `health.test.ts` | Health endpoint and dependency checks |
| `auth/tenant-isolation.test.ts` | Cross-tenant data isolation |
| `transactions/order-create.test.ts` | Inventory deduction on order creation |
| `transactions/order-cancel.test.ts` | Snapshot-based stock restore on cancel |
| `transactions/order-concurrent.test.ts` | Concurrent order invariants under load |
| `socket/socket-auth.test.ts` | WebSocket JWT auth and room membership |
| `error-paths/validation.test.ts` | Input validation and error responses |
| `resilience/redis-degradation.test.ts` | Graceful fallback when Redis is unavailable |

**Run**: `make test`

**Run with coverage**: `make test-coverage`

### 13.2 Load Tests

The [load-tests/](load-tests/) directory uses **k6**:

| Scenario | Description |
|---|---|
| `order-creation.js` | Concurrent order creation stress test |
| `report-generation.js` | Report generation stress test |
| `websocket-connections.js` | WebSocket concurrent connections |

**Run**:
```bash
make load-test-orders AUTH_TOKEN=<jwt> RESTAURANT_ID=<uuid> MENU_ITEM_ID=<uuid>
make load-test-reports AUTH_TOKEN=<jwt> RESTAURANT_ID=<uuid>
make load-test-websocket AUTH_TOKEN=<jwt> RESTAURANT_ID=<uuid>
```

---

## 14. Environment Configuration

### 14.1 Backend Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | ❌ | `development` | Environment mode |
| `PORT` | ❌ | `3000` | Server port |
| `DATABASE_URL` | ✅ | — | PostgreSQL connection string (Prisma) |
| `DIRECT_URL` | ✅ | — | PostgreSQL direct connection string (for migrations) |
| `SUPABASE_URL` | ✅ | — | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | — | Supabase service role key (for admin operations) |
| `REDIS_URL` | ❌ | — | Redis connection string (optional, for scaling) |
| `CORS_ORIGIN` | ❌ | `*` | Allowed CORS origins |
| `EMAIL_HOST` | ❌ | — | SMTP host (e.g. `smtp.gmail.com`) |
| `EMAIL_PORT` | ❌ | — | SMTP port (e.g. `587`) |
| `EMAIL_USER` | ❌ | — | SMTP username |
| `EMAIL_PASS` | ❌ | — | SMTP password/app password |
| `EMAIL_FROM` | ❌ | — | Sender email address |
| `ANTHROPIC_API_KEY` | ❌ | — | Anthropic API key (for AI reports) |
| `GOOGLE_AI_API_KEY` | ❌ | — | Google AI API key (for AI reports) |

### 14.2 Web Frontend Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | — | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | — | Supabase anonymous key |
| `NEXT_PUBLIC_API_URL` | ❌ | `http://localhost:3000` | Backend API base URL |

### 14.3 Mobile/Tablet Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | ✅ | — | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | ✅ | — | Supabase anonymous key |
| `EXPO_PUBLIC_API_URL` | ✅ | — | Backend API base URL |

### 14.4 Staging Additional Variables

| Variable | Description |
|---|---|
| `POSTGRES_USER` | PostgreSQL user for authenticated mode |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `POSTGRES_DB` | PostgreSQL database name |

---

## 15. How to Extend & Upgrade

This section provides a practical guide for developers who want to add features, modify behavior, or upgrade the system.

### 15.1 Adding a New API Resource (End-to-End)

Example: Adding a **Reservations** feature.

**Step 1: Update Prisma Schema** → `backend/prisma/schema.prisma`
```prisma
model Reservation {
  id           String   @id @default(uuid())
  restaurantId String
  customerName String
  customerPhone String
  date         DateTime @db.Date
  time         String
  partySize    Int
  tableId      String?
  status       String   @default("pending")
  notes        String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  restaurant Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  table      Table?     @relation(fields: [tableId], references: [id])

  @@index([restaurantId, date])
}
```

**Step 2: Generate and Apply Migration**
```bash
cd backend
npx prisma migrate dev --name add-reservations
```

**Step 3: Create Validation Schema** → `backend/src/reservations/validation.ts`
```typescript
import { z } from 'zod';

export const createReservationSchema = z.object({
  customerName: z.string().min(1),
  customerPhone: z.string().min(10),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  partySize: z.number().min(1),
  tableId: z.string().uuid().optional(),
  notes: z.string().optional(),
});
```

**Step 4: Create Controller** → `backend/src/reservations/controller.ts`
```typescript
import { prisma } from '../lib/prisma';
import { createReservationSchema } from './validation';

export async function createReservation(req: FastifyRequest, reply: FastifyReply) {
  const data = createReservationSchema.parse(req.body);
  const reservation = await prisma.reservation.create({
    data: {
      ...data,
      restaurantId: req.restaurantId,
    },
  });
  return reply.status(201).send(reservation);
}
```

**Step 5: Create Routes** → `backend/src/reservations/routes.ts`
```typescript
import { FastifyInstance } from 'fastify';
import { createReservation } from './controller';
import { authorize } from '../common/auth';

export async function reservationRoutes(fastify: FastifyInstance) {
  fastify.post('/', { preHandler: [authorize('owner', 'manager')] }, createReservation);
  // ... other routes
}
```

**Step 6: Mount Routes** → `backend/src/server.ts`
```typescript
import { reservationRoutes } from './reservations/routes';

await fastify.register(reservationRoutes, { prefix: '/restaurants/:restaurantId/reservations' });
```

**Step 7: Add Web Frontend Page** → `web/src/app/reservations/page.tsx`
- Add page component with table/list view + create/edit form
- Add API functions using React Query
- Add link in sidebar navigation

### 15.2 Modifying the Order Flow

The order lifecycle is managed in `backend/src/orders/`:

**Order Status Flow**:
```
pending → confirmed → preparing → ready → delivered → paid
                                                  ↗
pending → cancelled ────────────────────────────────
```

**To add a new status** (e.g., `dispatched` for delivery orders):
1. Add `'dispatched'` to the `OrderStatus` enum in `prisma/schema.prisma`
2. Run migration: `npx prisma migrate dev --name add-dispatched-status`
3. Update order status logic in controller
4. Update frontend status badges and timelines
5. Update Socket.io event emissions

### 15.3 Adding a New User Role

1. Add the role to the `UserRole` enum in `prisma/schema.prisma`
2. Run migration
3. Update `authorize()` calls to include/exclude the new role
4. Update role dropdown in web frontend
5. Update role permissions documentation

### 15.4 Adding Payment Gateway Integration

Currently, payment status is tracked manually. To integrate a gateway:

1. Install SDK: `npm install stripe` (or Razorpay)
2. Create `backend/src/payments/service.ts`
3. Add payment initiation and verification routes
4. Update `Order` model to store transaction details
5. Add payment UI components to frontend
6. Add webhook handler for payment confirmations

### 15.5 Adding Real-Time Events

The system already uses Socket.io. To add new events:

1. Define event in `backend/src/lib/socket.ts`
2. Emit event in controller: `io.to(restaurantId).emit('newEvent', data)`
3. Listen in frontend: `socket.on('newEvent', callback)`
4. Add TypeScript types for event payloads

### 15.6 Adding Image Upload

1. Install: `npm install @aws-sdk/client-s3 multer-s3`
2. Configure S3 bucket and credentials
3. Create upload middleware in `backend/src/lib/upload.ts`
4. Add upload route: `POST /menu/:id/image`
5. Update frontend to use file upload component

### 15.7 Adding Multi-Language Support (i18n)

**Backend**:
1. Install `i18next`
2. Create translation files in `backend/src/locales/`
3. Add middleware to detect `Accept-Language` header
4. Return translated error messages

**Web Frontend**:
1. Install `react-i18next`
2. Create translation files
3. Wrap app with `I18nextProvider`
4. Replace strings with `t('key')` calls

### 15.8 Database Migrations

The project uses Prisma with PostgreSQL:

1. Modify `prisma/schema.prisma`
2. Run: `npx prisma migrate dev --name description`
3. Review generated migration in `prisma/migrations/`
4. Test migration locally
5. Apply to production: `npx prisma migrate deploy`

### 15.9 Scaling Considerations

| Area | Current | Recommended for Scale |
|---|---|---|
| **Database** | Single PostgreSQL instance | Managed PostgreSQL (Supabase, RDS) or read replicas |
| **Backend** | Single instance | PM2 cluster mode or Kubernetes deployment |
| **Cache/Locks/Queues** | Redis (optional) | Redis Cluster for high availability |
| **File Storage** | URLs only | AWS S3 / Cloudflare R2 for uploads |
| **CDN** | None | CloudFront / Cloudflare for static assets |
| **Search** | Prisma queries | PostgreSQL full-text search or Elasticsearch |
| **Monitoring** | Prometheus/Grafana | Add APM (Datadog, New Relic) for production |

### 15.10 Upgrading Dependencies

```bash
# Check outdated packages
cd backend && npm outdated
cd web && npm outdated
cd mobile && npx expo install --check

# Update within semver ranges
npm update

# Major version upgrades (review changelogs first!)
npm install package@latest

# Key upgrade considerations:
# - React 19: Review breaking changes
# - Expo SDK: Use `npx expo install --fix` for compatible versions
# - Prisma: Review breaking changes in schema and queries
# - Next.js: Review App Router changes
```

### 15.11 Security Hardening for Production

> [!CAUTION]
> Before deploying to production, address these security items:

1. **Change all secrets**: Supabase keys, database passwords, API keys
2. **Enable PostgreSQL authentication** in production
3. **Set `CORS_ORIGIN`** to your actual domain (never use `*` in production)
4. **Use environment variables** for all configuration (no hardcoded values)
5. **Enable HTTPS** everywhere (Caddy handles this automatically)
6. **Review rate limits** and tighten for production
7. **Enable Row Level Security (RLS)** in Supabase for additional data protection
8. **Implement proper logging and monitoring**
9. **Regular security audits** and dependency updates
10. **Backup strategy** for PostgreSQL database

### 15.12 AI Features Configuration

The system supports optional AI-powered report narratives:

**Anthropic Claude**:
- Set `ANTHROPIC_API_KEY` environment variable
- Used for generating narrative insights in reports

**Google Gemini**:
- Set `GOOGLE_AI_API_KEY` environment variable
- Alternative to Claude for AI narratives

Both are optional - reports work without AI integration.

---

## Quick Reference: Local Development Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd Restaurant-management-system

# 2. Install all dependencies
make install
# Or manually:
cd backend && npm install && cd ..
cd web && npm install && cd ..
cd mobile && npm install && cd ..
cd tab && npm install && cd ..

# 3. Set up environment files
cp backend/.env.example backend/.env
# Edit backend/.env with DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

# 4. Set up web frontend
cp web/.env.example web/.env.local
# Edit web/.env.local with NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY

# 5. Migrate and seed demo data
make db-migrate
make db-seed

# 6. Start the servers
# Terminal 1 — API on http://localhost:3000
make dev-backend

# Terminal 2 — Web on http://localhost:3001
make dev-frontend

# 7. (Optional) Mobile and tablet apps
cd mobile && cp .env.example .env && npm install && npm start
cd tab && cp .env.example .env && npm install && npm start

# 8. Access the application
# Web Dashboard: http://localhost:3001
# API Server:    http://localhost:3000
# Health Check:  http://localhost:3000/health
# API Tests:     Run integration tests with `make test`
```

---

> [!NOTE]
> **Existing Documentation References**:
> - [README.md](README.md) — Project overview and quick start
> - [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System topology, data flows, inventory model, realtime design
> - [docs/DEPLOY.md](docs/DEPLOY.md) — Production deployment, env vars, Caddy, migrations
> - [docs/RESILIENCE.md](docs/RESILIENCE.md) — Failure modes, degradation matrix, recovery procedures
> - [docs/SCALABILITY.md](docs/SCALABILITY.md) — Scaling analysis, bottlenecks, load test baselines
> - [mobile/README.md](mobile/README.md) — Mobile app setup, architecture, production builds
> - [tab/README.md](tab/README.md) — Tablet app setup, KDS design, kitchen deployment
> - [load-tests/README.md](load-tests/README.md) — k6 scenarios and performance baselines

---

*Document updated to reflect current architecture: Fastify + PostgreSQL + Supabase Auth + Next.js + Expo SDK 52.*
