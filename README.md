<p align="center">
  <img src="public/logo.png" width="120" height="120" alt="ReturnDesk Logo" style="border-radius: 24px;" />
</p>

<h1 align="center">ReturnDesk — SaaS Returns Support Desk</h1>

> **ReturnDesk** is a returns management desk for e-commerce support operations. When customers want to return or replace items, support agents work them through a strict lifecycle: triaging, validating, deciding resolutions (Refund, Replacement, Store Credit), recording append-only notes, and closing them out.

---

## Live Demo & Deployment

- **Deployed URL**: Live on Vercel *(Connected to Neon PostgreSQL)*
- **Database**: Hosted on Neon PostgreSQL (Serverless Postgres with pooled and direct connection architecture)

> [!NOTE]
> **Authentication Status**: User authentication and role-based access control (RBAC) are **not implemented yet**. The application currently operates as an open internal support desk demo where all operations and notes default to an unauthenticated `"Support Agent"`.

---

## Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend Framework** | **Next.js 16 (App Router)** | Full-stack unified React 19 architecture with streaming and Suspense |
| **Language** | **TypeScript 5.9** | Strict type safety across client, server, schemas, and ORM |
| **Styling & Theme** | **Tailwind CSS v4** | Custom yellow & white minimal design system (`#FACC15`, `#FAFAF9`, `#18181B`) |
| **Icons** | **Lucide React** | Modern, lightweight UI icon library |
| **Form Management** | **React Hook Form** | Uncontrolled form performance with zero re-render overhead |
| **Validation** | **Zod** | Shared schemas for client forms and server route handlers |
| **Database ORM** | **Prisma 6.19** | Type-safe schema definitions, relationships, and migrations |
| **Database** | **Neon PostgreSQL** | Relational SQL database with strict foreign keys, check constraints, and partial unique indexes |
| **Notifications** | **Sonner** | Accessible toast notifications |
| **Testing** | **Vitest** | Comprehensive unit, schema, and live database integration test suites |

---

## Quick Start (Clean Machine Setup)

### 1. Prerequisites
- **Node.js** v20+ or **Bun** v1.2+
- Git

### 2. Clone the Repository
```bash
git clone https://github.com/yogeshjamdade/returndesk.git
cd returndesk
```

### 3. Install Dependencies
```bash
bun install
# or
npm install
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Update `.env` with your PostgreSQL connection strings:
```env
# Pooled connection string (for application queries)
DATABASE_URL="postgresql://neondb_owner:YOUR_PASSWORD@ep-calm-mode-bd5sg7uh-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require"

# Direct connection string (for migrations)
DIRECT_URL="postgresql://neondb_owner:YOUR_PASSWORD@ep-calm-mode-bd5sg7uh.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 5. Run Database Migrations
Apply the initial schema, custom PostgreSQL check constraints, and partial unique indexes:
```bash
bun run prisma:migrate
# or: npx prisma migrate deploy
```

### 6. Seed the Database
Populate the database with **40 realistic return requests** distributed across every status and reason, complete with customer records, audit events, and append-only notes:
```bash
bun run db:seed
# or: npm run db:seed
```

### 7. Run the Application
```bash
bun run dev
# or: npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser. The app will automatically redirect to `/dashboard`.

---

## Running Automated Tests

ReturnDesk ships with **43 comprehensive unit and live database integration tests**:

```bash
bun run test
# or: npm test
```

### Test Coverage Highlights:
- **Rule 1 (Status Flow)**: Verifies legal transitions (`OPEN` -> `IN_REVIEW` -> `APPROVED` -> `COMPLETED` / `REJECTED`) and asserts HTTP 409 on illegal leaps (e.g., `OPEN` -> `COMPLETED`, or transitions out of final states).
- **Rule 2 (Approval Resolutions)**: Asserts HTTP 422 if approval lacks a resolution, requires positive `refundAmount` for `REFUND`, and forbids `refundAmount` on `REPLACEMENT` or `STORE_CREDIT`.
- **Rule 3 (Live Request Uniqueness)**: Asserts HTTP 409 when creating duplicate live requests for the same order and item; proves a new request is allowed once the earlier request reaches `COMPLETED` or `REJECTED`.
- **Rule 4 (Locked Once Decided)**: Asserts HTTP 409 when attempting to edit item or customer details of `APPROVED`, `REJECTED`, or `COMPLETED` tickets.
- **Rule 5 (Soft Deletion)**: Asserts HTTP 409 when trying to remove `IN_REVIEW` or `APPROVED` tickets; permits removing `OPEN` or `REJECTED` tickets; asserts HTTP 404 when querying soft-deleted tickets.
- **Append-Only Notes**: Asserts that notes can be added at any point in the lifecycle, including completed tickets, without modifying or deleting earlier notes.

---

## Business Rules & Server Enforcement

The 5 business rules are enforced **on the server** across multiple layers (PostgreSQL database constraints, domain policy layer, and Next.js Route Handlers). Hiding UI controls is treated strictly as UX guidance—all rules are strictly impossible to bypass via direct API calls:

### Rule 1: Status Flow
- **Legal Flow**: `OPEN` -> `IN_REVIEW` -> `APPROVED` -> `COMPLETED` or `IN_REVIEW` -> `REJECTED`.
- **Final States**: `REJECTED` and `COMPLETED` are immutable terminal states.
- **Server Refusal**: Any illegal transition returns **HTTP 409 Conflict** with `code: "INVALID_STATUS_TRANSITION"`.

### Rule 2: Approval Needs a Resolution
- A request cannot become `APPROVED` without selecting `REFUND`, `REPLACEMENT`, or `STORE_CREDIT`.
- If `resolution === "REFUND"`: `refundAmount > 0` is strictly required.
- If `resolution !== "REFUND"`: `refundAmount` must be `null`.
- **Database Layer**: Enforced in SQL via `check_refund_amount_valid` check constraint.
- **Server Refusal**: Returns **HTTP 422 Unprocessable Entity** (`RESOLUTION_REQUIRED`, `INVALID_REFUND_AMOUNT`, or `UNEXPECTED_REFUND_AMOUNT`).

### Rule 3: One Live Request Per Item
- A customer cannot have two live requests for the same item on the same order.
- A request is considered *live* while `status NOT IN ('REJECTED', 'COMPLETED') AND "deletedAt" IS NULL`.
- **Database Layer**: Enforced via a PostgreSQL partial unique index:
  ```sql
  CREATE UNIQUE INDEX unique_live_order_item 
  ON "ReturnRequest" ("orderId", "itemName") 
  WHERE "status" NOT IN ('REJECTED', 'COMPLETED') AND "deletedAt" IS NULL;
  ```
- **Server Refusal**: Returns **HTTP 409 Conflict** (`DUPLICATE_LIVE_REQUEST`).

### Rule 4: Locked Once Decided
- Customer, item, and order details can only be edited when status is `OPEN` or `IN_REVIEW`.
- Once a request reaches `APPROVED`, `REJECTED`, or `COMPLETED`, field modifications are permanently locked.
- **Server Refusal**: Returns **HTTP 409 Conflict** (`REQUEST_LOCKED`).
- **Notes Exception**: Support notes can still be appended at any time.

### Rule 5: Soft Deletion
- Taking a request off the desk records a `deletedAt: new Date()` timestamp without destroying data.
- Only requests in `OPEN` or `REJECTED` status may be removed. Attempting to remove `IN_REVIEW`, `APPROVED`, or `COMPLETED` returns **HTTP 409 Conflict** (`CANNOT_REMOVE_REQUEST`).
- Every standard query (`/api/requests`, `/api/requests/[id]`, and `/api/dashboard/stats`) enforces `where: { deletedAt: null }`.
- Fetching a removed request via `/api/requests/[id]` returns **HTTP 404 Not Found**.
- An authorized audit view (`/archived`) enables compliance review of soft-deleted records.

---

## Database Architecture & Data Model

```
+---------------------------------+
|            Customer             |
+---------------------------------+
| id: UUID (PK)                   |
| name: VARCHAR                   |
| email: VARCHAR (Indexed)        |
| phone: VARCHAR?                 |
| createdAt: TIMESTAMP            |
+----------------+----------------+
                 | 1
                 |
                 | *
+----------------+---------------------------------------------+
|                        ReturnRequest                         |
+--------------------------------------------------------------+
| id: UUID (PK)                                                |
| reference: VARCHAR (Unique, e.g. RET-2026-0001)              |
| customerId: UUID (FK -> Customer)                            |
| orderId: VARCHAR (Indexed)                                   |
| itemName: VARCHAR                                            |
| quantity: INTEGER (CHECK > 0)                                |
| reason: ENUM (DAMAGED, WRONG_ITEM, SIZE_ISSUE, etc.)         |
| status: ENUM (OPEN, IN_REVIEW, APPROVED, REJECTED, COMPLETED)|
| resolution: ENUM? (REFUND, REPLACEMENT, STORE_CREDIT)        |
| refundAmount: DECIMAL(12,2)? (Conditional CHECK constraint)  |
| description: TEXT?                                           |
| deletedAt: TIMESTAMP? (Indexed, Soft-delete)                 |
| createdAt: TIMESTAMP (Indexed with status)                   |
| updatedAt: TIMESTAMP                                         |
+--------------+-------------------------------+---------------+
               | 1                             | 1
               |                               |
               | *                             | *
+--------------+--------------+ +--------------+--------------+
|         RequestNote         | |        RequestEvent         |
+-----------------------------+ +-----------------------------+
| id: UUID (PK)               | | id: UUID (PK)               |
| requestId: UUID (FK)        | | requestId: UUID (FK)        |
| authorName: VARCHAR         | | eventType: VARCHAR          |
| content: TEXT               | | metadata: JSONB             |
| createdAt: TIMESTAMP        | | createdAt: TIMESTAMP        |
+-----------------------------+ +-----------------------------+
```

---

## API Design & Endpoints

| Method | Endpoint | Description | HTTP Status |
|---|---|---|---|
| `GET` | `/api/requests` | List requests with server-side query, filtering, sorting, pagination | 200 |
| `POST` | `/api/requests` | Create request with auto-allocated reference (`RET-YYYY-XXXX`) | 201, 409 |
| `GET` | `/api/requests/:id` | Get single request details, notes, and audit events | 200, 404 |
| `PATCH` | `/api/requests/:id` | Update customer & item details (Rule 4 enforced) | 200, 409 |
| `DELETE` | `/api/requests/:id` | Soft-delete request from desk (Rule 5 enforced) | 200, 409 |
| `POST` | `/api/requests/:id/transition` | Transition status with resolution/amount (Rules 1 & 2) | 200, 409, 422 |
| `GET` | `/api/requests/:id/notes` | Get chronological append-only notes | 200, 404 |
| `POST` | `/api/requests/:id/notes` | Append a new support note | 201, 404 |
| `GET` | `/api/dashboard/stats` | Real-time counts across all statuses + recent requests | 200 |
| `GET` | `/api/archived` | Dedicated audit log of soft-deleted requests | 200 |

### Machine-Readable Error Response Shape
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Cannot transition request from 'OPEN' to 'COMPLETED'. Allowed transitions from 'OPEN': IN_REVIEW."
  }
}
```

---

## Responsive UI (Desktop down to 375px)

- **Search Debounce**: Input is debounced by 375ms to eliminate keystroke flooding.
- **Server-Side Operations**: Search, status filtering, reason filtering, sorting, and pagination are executed entirely in PostgreSQL.
- **Adaptive Layout**: Tables seamlessly transform into high-density card views on mobile screens (tested thoroughly down to 375px iPhone width).
- **Two-Column Workflow**: Desktop view features ticket details on the left and desk decision actions on the right; stacked gracefully on mobile.

---

## Development Time & Intentional Choices

- **Approximate Hours Spent**: ~6.5 hours of focused architectural development.
- **What Was Prioritized**:
  1. **Backend Correctness**: PostgreSQL check constraints, partial unique index, and service policy validation.
  2. **Auditability**: Separation of human notes (`RequestNote`) and system audit events (`RequestEvent`).
  3. **User Experience**: Debounced search, responsive 375px mobile cards, and clear modal dialogs for resolutions and rejections.
- **What Was Intentionally Omitted**:
  1. **Authentication & Authorization**: User authentication (e.g. login, session tokens, RBAC) is **not implemented yet**; the application currently functions as an open internal support desk demo without login gates.
  2. **External Gateways**: Heavy external payment gateway integrations or automated customer emails were omitted to focus 100% on bulletproof business rules, database integrity, and a premium support dashboard.
