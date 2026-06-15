# GT Orders & Stocks Roadmap

## Document Purpose

This roadmap defines the recommended milestone structure for turning the current system into a lightweight formal ERP for order, inventory, shipment, and invoice control.

This roadmap is written for the current project state:

- Next.js monolith
- Railway PostgreSQL via `DATABASE_URL`
- Prisma data access
- Live Inventory / Customers / Sales Orders
- Role login already active
- Local, GitHub, and Railway previously aligned before handoff

It should be used together with:

- `docs/gt-orders-stocks-erp-spec.md`
- `docs/erp-qc-checklist.md`
- `docs/iteration-review-template.md`

## Project Position

Current stage:

- Foundation is working
- Core CRUD is working
- UI is moving from prototype-style admin pages toward ERP-style workspace
- Formal ERP document flow is not complete yet

Recommended overall direction:

- Front-end structure: Odoo-like
- Business flow: ERPNext-like
- Complexity level: Dolibarr-like

## Milestone Overview

The project should be completed in 5 milestones.

### Milestone 1: Foundation Cleanup

Objective:

- clean shared server logic
- clean repeated API logic
- unify core UI shell and shared components
- establish QC and review workflow

Included:

- shared input parsing helpers
- shared sales-order serialization helpers
- base UI cleanup
- documentation and QC setup

Completion standard:

- build and lint are stable
- shared logic is centralized
- core layout system is consistent
- QC docs exist and are usable

Cloud verification:

- Optional
- Only needed after local verification is stable

Status:

- In progress, near completion

### Milestone 2: ERP-style Frontend Pass

Objective:

- make Inventory, Customers, and Sales Orders look and behave more like a formal ERP

Included:

- consistent page headers
- KPI summary cards
- clearer action hierarchy
- list/detail workspace layout
- selection clarity
- better page grouping

Completion standard:

- all 3 core pages have unified ERP structure
- page hierarchy is clear within seconds
- primary actions are obvious
- key status and summary info is visible

Cloud verification:

- Recommended after completion
- Good checkpoint for business-user visual review

Status:

- Started

### Milestone 3: Sales Order Formalization

Objective:

- turn Sales Order into a more formal transaction document

Included:

- cleaner status model
- stronger header summary
- billing and fulfillment separation
- related records area
- better document-level workflow clarity

Completion standard:

- Sales Order clearly acts as main transaction document
- next action is obvious from order state
- UI supports future shipment and invoice integration

Cloud verification:

- Required
- This is the first milestone where live workflow review becomes business-critical

Status:

- Not started

### Milestone 4: Shipment / Delivery Module

Objective:

- introduce a formal fulfillment layer between Sales Order and stock movement

Included:

- Shipment list
- Shipment detail
- create shipment from order
- shipment status flow
- partial shipment handling

Completion standard:

- order fulfillment is no longer implied only by order status
- shipment becomes explicit business document
- future inventory deduction logic has correct home

Cloud verification:

- Required
- Must test with live order flow carefully

Status:

- Not started

### Milestone 5: Sales Invoice Module

Objective:

- introduce formal invoice document workflow

Included:

- Invoice list
- Invoice detail
- source order linkage
- payment status visibility
- customer invoice relationship

Completion standard:

- the system supports formal order-to-invoice workflow
- invoice status is visible and auditable
- customers can be reviewed from both operational and billing perspectives

Cloud verification:

- Required
- Strongly recommended with live scenario review

Status:

- Not started

## Verification Strategy

Not every iteration should be pushed to cloud.

### Local Verification

Every meaningful round should include:

1. `npm run lint`
2. `npm run build`
3. local browser verification when UI changed

### Milestone Verification

Push / GitHub / Railway verification should happen:

- after a milestone reaches local stability
- after QC review passes
- before treating that milestone as complete

### Recommended Push Rhythm

- Small local iteration: no push required
- Mid-size internal checkpoint: optional push
- Full milestone completion: push recommended or required

## Recommended Sequence

Recommended next working order:

1. finish Milestone 1
2. complete Milestone 2 visual and UX pass
3. formalize Sales Order in Milestone 3
4. add Shipment module
5. add Sales Invoice module

Do not start Shipment or Invoice before Sales Order is cleaned up enough to act as the main transaction document.

## Milestone Exit Rules

A milestone should only be treated as complete when:

- scope goals are visibly met
- ERP logic is still correct
- local lint/build pass
- local browser review is completed if UI changed
- remaining risks are documented

If relevant:

- cloud verification is completed

## Current Progress Review

### Completed or mostly completed

- live PostgreSQL connection
- Product CRUD
- Customer CRUD
- Sales Order CRUD
- role login
- reserved / available stock calculation
- shared server-side helper cleanup
- initial ERP-style UI pass
- QC checklist and review template

### Still missing for formal ERP maturity

- stronger Sales Order state model
- related-records structure
- Shipment document model
- Sales Invoice document model
- richer role boundaries
- more formal document workflow

## Next Recommended Action

Before starting new modules, complete the following:

1. finalize Milestone 1
2. finish Milestone 2 page refinement
3. lock down the Sales Order direction for Milestone 3

After that, begin implementation with milestone-by-milestone review using the QC documents.
