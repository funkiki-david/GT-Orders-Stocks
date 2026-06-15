# GT Orders & Stocks

Internal inventory, customer, and sales order management system built with Next.js, Prisma, and Railway PostgreSQL.

## Current Status

- Single Next.js application with App Router.
- PostgreSQL is hosted on Railway and connected through `DATABASE_URL`.
- Prisma is used via [`lib/db.ts`](/Users/davidz/Documents/GT%20Orders%20and%20Stock/lib/db.ts).
- Authentication is role-based with `ADMIN`, `MANAGER`, and `WAREHOUSE`.
- Current UI label is `Version 0.6`.
- Inventory, Customers, and Sales Orders all read and write live PostgreSQL data.

## Live Modules

### Inventory

- Product list with SKU search and sorting.
- Add and edit product drawer.
- Reserved and Available quantities are calculated dynamically from active sales orders.

### Customers

- Customer list with search and sorting.
- Add and edit customer drawer.
- Customer order history is shown from linked sales orders.

### Sales Orders

- Sales order list, create flow, detail panel, and status updates.
- Line item add and edit flows.
- Customer and SKU suggestions during order creation.
- Totals and reserved inventory update from live order data.

## Local Development

```bash
npm install
npm run lint
npm run build
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Notes

- Do not reset or reseed the production-connected database.
- Do not expose `DATABASE_URL`.
- Do not run Prisma migrations unless explicitly approved.
- Commit, push, and deploy only with human approval.

## Architecture Notes

- `app/` contains pages and API routes.
- `components/` contains reusable UI building blocks.
- `lib/server/` contains shared server-side parsing, serialization, and sales-order helpers.
- `prisma/schema.prisma` defines the current database models.

## Rebuild Focus

The `6.15` rebuild keeps the existing schema and workflows intact while improving maintainability:

- Shared API input parsing and validation.
- Shared sales-order serialization and status mapping.
- Shared order total synchronization for sales-order items.
- Cleaner documentation that reflects the real live system instead of the original prototype phase.
