# GT Orders & Stocks Iteration Review Template

Use this template at the end of each meaningful implementation round.

It is designed to work with:

- `docs/erp-qc-checklist.md`
- the single-agent workflow
- ERP-focused UI and workflow improvements

---

## Iteration Title

Short name for the round.

Example:

- Inventory ERP layout pass
- Sales Order status cleanup
- Customer account panel restructure

## Objective

State the main goal of the round in 1 to 3 lines.

Checklist:

- What module is affected?
- Is this a UI, workflow, logic, or structure update?
- What exact improvement should be visible after the round?

## Scope

List the intended scope only.

- Included:
- Included:
- Included:

- Not included:
- Not included:

## Changes Made

Summarize the actual implementation.

### Product / UX

- What changed in the interface?
- What changed in the workflow?
- What became clearer or more ERP-like?

### Code / Structure

- What files or modules changed?
- What shared logic was introduced, simplified, or removed?
- What technical cleanup was done?

## QC Result

Fill each gate with `pass`, `partial`, or `fail`.

- Goal Check:
- Spec Check:
- ERP Logic Check:
- UI/UX Check:
- Code Quality Check:
- Verification Check:
- Risk Check:

## Verification

Record exactly what was checked.

- `npm run lint`:
- `npm run build`:
- Browser verification:
- Other:

## ERP Logic Notes

Explain whether the round improved or preserved the intended ERP structure.

Questions to answer:

- Is module responsibility clearer?
- Is the sales / inventory / customer relationship still correct?
- Did any shortcut or workaround weaken the formal ERP direction?

## UI/UX Notes

Explain whether the interface is more usable for daily operations.

Questions to answer:

- Is the page hierarchy clearer?
- Is the primary action easier to find?
- Is the selected record easier to understand?
- Does the page feel more like an ERP and less like a generic admin panel?

## Remaining Risks

List what still needs caution.

- Risk:
- Risk:
- Risk:

## Follow-up Options

List the next sensible steps.

### Recommended Next Step

One best next step only.

### Optional Future Steps

- Option:
- Option:
- Option:

## Sign-off Rule

An iteration should only be treated as complete when:

- the objective is visibly met
- QC gates are mostly `pass`
- verification is recorded
- remaining risks are clearly stated

