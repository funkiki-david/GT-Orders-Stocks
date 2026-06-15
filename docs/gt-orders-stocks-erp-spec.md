# GT Orders & Stocks ERP Specification

## Document Purpose

This document defines the intended product structure for GT Orders & Stocks as a lightweight ERP system.

The goal is not to become a full accounting ERP.

The goal is to become a clean, reliable operational system for:

- inventory control
- customer account visibility
- sales order management
- shipment workflow
- sales invoice workflow

## Product Positioning

Working definition:

GT Orders & Stocks is a lightweight ERP for a small trading business that needs to manage stock, customers, sales orders, shipments, and invoices in one operational workspace.

This system should feel:

- more formal than a custom admin panel
- lighter than a full enterprise suite
- easier to use than dense legacy ERP software

## Product Principles

### 1. Order first, not dashboard first

The main operational center is the sales document flow, not abstract analytics.

### 2. Search-first workflow

Users should be able to search, select, review, and act quickly.

### 3. Clear document roles

Each business document should have a clear responsibility:

- Product = item master
- Customer = account master
- Sales Order = sales transaction document
- Shipment = fulfillment document
- Invoice = billing document

### 4. Simple but formal

The system should feel like an ERP without becoming too heavy.

## Core Business Flow

Recommended formal workflow:

1. Customer Master
2. Product / SKU Master
3. Sales Order
4. Shipment / Delivery
5. Sales Invoice
6. Payment tracking in later phase

## Current Modules

### Inventory

Purpose:

- manage SKU master data
- display stock availability
- help operational decisions before fulfillment

Current fields:

- SKU Code
- Product Name
- Category
- Qty CTN
- Reserved Qty
- Available Qty
- Pallet Location
- Selling Price

Current rules:

- Reserved is calculated from active Sales Orders
- Available = On Hand - Reserved

Future requirements:

- low stock visibility
- negative available visibility
- related orders panel
- future stock ledger

### Customers

Purpose:

- store customer account data
- show relationship between customer and transactions

Current fields:

- Company Name
- Contact Person
- Phone
- Email
- Billing Address
- Shipping Address
- Payment Term
- Sales Rep
- Notes

Future requirements:

- account status
- open orders count
- unpaid invoices count
- customer transaction overview

### Sales Orders

Purpose:

- act as the main sales transaction document
- reserve demand
- track fulfillment progress

Current fields:

- Sales Order Number
- Order Date
- Ship Date
- Customer
- PO Number
- Payment Info
- Ship Method
- Sales Rep
- Line Items
- Total Qty
- Subtotal
- Fulfillment Status
- Payment Status
- Cancel Reason
- Status Notes

Future requirements:

- stronger state model
- related shipments
- related invoices
- clearer header summary
- more formal next-step actions

## Future Modules

### Shipment / Delivery

Purpose:

- represent actual fulfillment
- separate shipment activity from order status

Required fields:

- Shipment Number
- Source Sales Order
- Customer
- Ship Date
- Shipment Status
- Line Items
- Shipped Qty
- Remaining Qty
- Carrier / Tracking
- Notes

Recommended statuses:

- Draft
- Ready to Ship
- Partially Shipped
- Shipped
- Cancelled

### Sales Invoice

Purpose:

- represent billing document
- connect operational order flow to customer receivable flow

Required fields:

- Invoice Number
- Source Sales Order
- Source Shipment if used later
- Customer
- Invoice Date
- Due Date
- Invoice Status
- Payment Status
- Amount
- Notes

Recommended statuses:

- Draft
- Issued
- Partially Paid
- Paid
- Overdue
- Cancelled

## UI Structure Specification

Each module page should follow the same base structure.

### Page Layout

1. Module header
2. KPI summary cards
3. Search / filter / primary action bar
4. Main workspace
5. Related records / history / activity

### Main Workspace Pattern

Preferred structure:

- left side = working list or queue
- right side = detail panel

This pattern should remain consistent across:

- Inventory
- Customers
- Sales Orders
- future Shipments
- future Invoices

## Page-by-Page Specification

### Inventory Page

Header:

- title: `Inventory Control`
- short instruction explaining stock master and availability

Summary cards:

- SKU Records
- On Hand
- Reserved
- Available

Action bar:

- search
- sort
- future filters for category or exception state
- `Add SKU`
- `Sync Now`

List should emphasize:

- SKU
- Category
- On Hand
- Reserved
- Available

Detail should emphasize:

- current selected item
- stock summary
- master profile
- related orders
- activity

### Customers Page

Header:

- title: `Customer Accounts`

Summary cards:

- Customers
- Orders
- Total Sales
- Waiting / Open Follow-up

Action bar:

- search
- sort
- future filter by sales rep or status
- `Add Customer`

List should emphasize:

- Company Name
- Orders
- Last Order
- future account status

Detail should emphasize:

- profile
- payment term
- related orders
- related invoices
- account summary

### Sales Orders Page

Header:

- title: `Sales Order Management`

Summary cards:

- Open Orders
- Total Amount
- Unpaid Orders
- Pending Fulfillment

Action bar:

- search
- sort
- future filters by status, customer, and date
- `Create Sales Order`

List should emphasize:

- Sales Order Number
- Date
- Customer
- Fulfillment Status
- Billing Status in later phase

Detail should emphasize:

- document header summary
- order info
- item lines
- status
- related records
- notes / activity

Primary actions:

- `Create Sales Order`
- `Save Details`
- `Update Status`
- `Add Item`

Future actions:

- `Create Shipment`
- `Create Invoice`

## Status Model Specification

### Current Transitional Model

Current system uses:

- Open
- Shipped
- Billed Closed
- Cancelled

### Recommended Formal Model

For future Sales Order maturation, separate:

#### Fulfillment Status

- Draft
- Confirmed
- Partially Shipped
- Fully Shipped
- Cancelled
- Closed

#### Billing Status

- Not Invoiced
- Partially Invoiced
- Fully Invoiced

This is not required to be implemented immediately, but it is the target direction.

## Role Specification

### ADMIN

Can:

- view everything
- edit master data
- edit orders
- manage shipment and invoice workflow
- cancel documents

### MANAGER

Can:

- create and edit customers
- create and edit sales orders
- review inventory
- create invoices and shipments in later phase

### WAREHOUSE

Can:

- view inventory
- view orders
- process shipment tasks in later phase

Should not:

- freely edit customer master
- freely change invoice values

## Data Relationship Direction

Current models:

- Product
- Customer
- SalesOrder
- SalesOrderItem

Recommended future models:

- Shipment
- ShipmentItem
- SalesInvoice
- SalesInvoiceItem

Relationship direction:

- one Customer -> many SalesOrders
- one SalesOrder -> many SalesOrderItems
- one SalesOrder -> many Shipments
- one Shipment -> many ShipmentItems
- one SalesOrder -> many SalesInvoices
- one SalesInvoice -> many SalesInvoiceItems

## What Formal ERP Means For This Project

This project should be considered more formal when the following are true:

- each page has clear module identity
- document statuses are visible and meaningful
- next action is obvious
- related documents are explicit
- list and detail responsibilities are separated
- Inventory, Customer, Order, Shipment, and Invoice concerns are not mixed together

## Out of Scope For Now

The following should remain out of scope unless explicitly approved later:

- full accounting ledger
- purchase workflow
- advanced warehouse logic
- multi-warehouse allocation
- tax engine complexity
- deployment automation changes
- database migrations without explicit approval

## Immediate Implementation Priority

The next recommended implementation order is:

1. complete current UI and foundation cleanup
2. strengthen Sales Order structure
3. design and implement Shipment
4. design and implement Sales Invoice

This sequence should be followed unless a business priority changes.
