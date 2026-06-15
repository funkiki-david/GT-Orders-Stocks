# Shipment Module Specification

## Purpose

This document defines the intended Milestone 4 structure for the Shipment module before database persistence is introduced.

The current implementation goal is:

- make shipment a visible business document
- stop relying on Sales Order status alone for fulfillment meaning
- define what a formal shipment workspace should review before release

## Position In Document Flow

Recommended flow:

1. Customer
2. Product / SKU
3. Sales Order
4. Shipment
5. Sales Invoice

Shipment should sit between commercial order entry and invoice follow-up.

## Current Implementation Rule

At the current stage, shipment records are derived from Sales Orders only.

This means:

- shipment UI is formalized
- shipment data is not yet persisted in a separate table
- no database migration is required in this slice
- no inventory deduction logic changes are introduced in this slice

## Shipment Workspace Layout

The Shipment page should behave like an ERP release workspace.

Preferred structure:

1. Page header
2. KPI cards
3. Search / queue filter / primary action bar
4. Left queue
5. Right shipment review panel
6. Draft drawer

## Queue Design

The left queue should help the warehouse or operations user answer:

- which shipment candidate is selected
- which orders are ready now
- which orders are blocked
- which records are already closed or historical

Recommended visible columns:

- Shipment Number
- Customer
- Ship Date
- Readiness

## Shipment Review Panel

The right panel should answer:

- what document am I looking at
- is it ready to release
- what blocks release
- where is it shipping to
- what line items are expected
- what is the next formal action

Recommended sections:

### 1. Release Readiness

Should show:

- readiness label
- document note
- whether the record is audit-only or executable

### 2. Shipment Header

Should show:

- Shipment Number
- Source Sales Order
- Customer
- PO Number
- Ship Date
- Ship Method
- Sales Rep
- Total Qty

### 3. Release Control

Should show:

- blocker list
- missing fields
- next action text

### 4. Ship-to / Account

Should show:

- contact person
- phone
- ship-to address
- payment term
- payment info

### 5. Shipment Lines

Should show:

- SKU
- Description
- Category
- Qty

## Readiness Model

Recommended readiness labels for the current pre-persistence slice:

- `Ready for Release`
- `Needs Review`
- `Blocked`
- `Completed`
- `Closed`

These are UI-facing readiness labels and do not need to match future database enum names exactly.

## Blocker Logic

At minimum, shipment release should be blocked or reviewed when:

- the source Sales Order is cancelled
- customer is missing
- ship date is missing
- ship method is missing
- the order has no line items
- total shipment quantity is zero or invalid

## Primary Actions

Current slice should allow:

- search shipment candidates
- filter queue
- select record
- open shipment draft

Current slice should not yet implement:

- final release persistence
- carrier booking
- tracking capture
- partial shipment save
- shipped qty persistence
- shipment print document

## Milestone 4.1 Exit Standard

This slice can be considered complete when:

- Shipment has a formal page in navigation
- Shipment page feels like a release workspace, not a placeholder
- readiness and blockers are visible
- ship-to information is visible where possible
- lint passes
- build passes
- local browser review passes
