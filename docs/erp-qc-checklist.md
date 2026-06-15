# GT Orders & Stocks ERP QC Checklist

This document defines the quality-control gate for all future project iterations.

The goal is to keep every step aligned with:

- lightweight ERP direction
- clear business logic
- maintainable implementation
- user-friendly internal operations UI

This project uses a single-agent workflow, so Codex performs both implementation and QC review in sequence.

## QC Workflow

Every meaningful iteration should pass through these seven checks:

1. Goal Check
2. Spec Check
3. ERP Logic Check
4. UI/UX Check
5. Code Quality Check
6. Verification Check
7. Risk Check

If a change fails one of these checks, it should be revised before being treated as complete.

## 1. Goal Check

Before changing anything, confirm the exact purpose of the iteration.

Questions:

- What module is being changed?
- Is this a UI improvement, workflow improvement, data-model improvement, or bug fix?
- Does this iteration change business behavior or only presentation?
- Is the scope small enough to verify safely?

Pass criteria:

- The iteration has a single primary objective.
- The objective is stated in concrete terms.
- The expected outcome is observable.

## 2. Spec Check

Confirm that the change supports the current ERP direction rather than introducing random admin-panel behavior.

Questions:

- Does this match the current product spec direction?
- Does this make the system feel more like a formal ERP?
- Does it preserve the intended page structure and module responsibilities?
- Does it avoid introducing features that belong in another module?

Pass criteria:

- The change fits the current module purpose.
- The change reinforces existing product direction.
- No unrelated workflow is mixed into the page.

## 3. ERP Logic Check

Validate that the business logic still follows a formal ERP-style model.

### Inventory

Questions:

- Are `On Hand`, `Reserved`, and `Available` still logically correct?
- Is reserved stock still derived from valid order demand?
- Has anything accidentally made Sales Order directly behave like shipment deduction?

Pass criteria:

- Inventory numbers remain internally consistent.
- Reservation logic remains explicit and understandable.

### Customers

Questions:

- Is the customer page still an account view rather than only a contact record?
- Are summary values derived from related transactions rather than random manual edits?

Pass criteria:

- Customer remains the account master.
- Transaction summary stays linked to order or invoice data.

### Sales Orders

Questions:

- Is Sales Order still the main transaction document?
- Are order statuses explicit and business-oriented?
- Are next-step actions clear, such as update status, create shipment, or create invoice?

Pass criteria:

- Sales Order remains the center of sales workflow.
- Status and action design matches ERP expectations.

### Future Shipments and Invoices

Questions:

- If shipment or invoice features are introduced, are they modeled as related documents rather than hidden fields inside Sales Order?

Pass criteria:

- Related-document design is preserved.

## 4. UI/UX Check

Validate whether the page feels like a usable internal business system.

### General

Questions:

- Is the page hierarchy obvious within 3 seconds?
- Can the user tell what this page is for?
- Can the user identify the selected record?
- Can the user identify the next main action?

Pass criteria:

- Module header is clear.
- Summary information is visible.
- Search and actions are easy to find.
- Primary action is obvious.

### Lists

Questions:

- Does the list support scanning quickly?
- Are the columns limited to high-frequency information?
- Is the selected row visually obvious?

Pass criteria:

- List is readable.
- List supports search-first workflow.
- Selection state is clear.

### Detail Panels

Questions:

- Is important information shown before secondary information?
- Are fields grouped by business meaning?
- Are notes and history secondary instead of dominant?

Pass criteria:

- Header summary appears before raw fields.
- Related records are separated from master fields.
- Detail layout supports repeated daily use.

### Bad Signs

If any of these appear, the change should be questioned:

- Too many buttons on one screen
- Important status buried in body text
- No clear distinction between list and detail
- Every field given equal visual weight
- Decorative UI with weak operational clarity

## 5. Code Quality Check

Review the implementation as code, not only as UI.

Questions:

- Is there duplicated logic that should be shared?
- Are names clear and stable?
- Is the module doing too many jobs?
- Is the code more maintainable after the change?
- Did the change preserve existing business behavior where intended?

Pass criteria:

- No obvious logic duplication without reason.
- Code structure is at least as clean as before.
- New abstractions are justified and readable.

## 6. Verification Check

Every iteration should run the available checks unless explicitly skipped for a user-approved reason.

Standard verification order:

1. `npm run lint`
2. `npm run build`
3. Local browser check for affected pages when UI changed

If available in the future, also run:

4. `typecheck`
5. `test`

Pass criteria:

- Lint passes
- Build passes
- Affected UI is visually checked when relevant

## 7. Risk Check

Before closing the iteration, identify remaining risks clearly.

Questions:

- What was not verified?
- What business edge cases may still exist?
- Did this change improve the system without overreaching?
- Is there any mismatch between local UI and future live behavior?

Pass criteria:

- Remaining risks are stated plainly.
- No hidden assumptions are left unmentioned.

## Required Iteration Report Format

From now on, each implementation round should be summarized in this format:

### Objective

- What this iteration aimed to improve

### Changes Made

- What was changed
- Which pages, components, or modules were affected

### QC Result

- Goal Check: pass/fail
- Spec Check: pass/fail
- ERP Logic Check: pass/fail
- UI/UX Check: pass/fail
- Code Quality Check: pass/fail
- Verification Check: pass/fail
- Risk Check: pass/fail

### Remaining Risks

- What still needs caution

### Next Recommendation

- The most sensible next step

## Current Project Direction Reminder

The current intended direction for GT Orders & Stocks is:

- Odoo-like front-end structure
- ERPNext-like business document flow
- Dolibarr-like simplicity

In practice this means:

- Keep the interface operational and readable
- Keep Sales Order as the main transaction document
- Keep Inventory, Customers, Orders, Shipments, and Invoices as separate concerns
- Avoid turning pages into generic admin forms
