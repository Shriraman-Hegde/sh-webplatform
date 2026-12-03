---
title: Kit review fixes - Plan
type: fix
date: 2026-12-03
topic: kit-review
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Kit review fixes - Plan

## Goal Capsule

**Objective:** A person can open two toasts without one covering the other, move into a hover card and a tooltip from the keyboard, read a read-only rating, and follow previous and next arrows in a right-to-left page. An agent that asks the CLI or the MCP server gets the event payload, the theme language hook, and a catalog that does not offer the workbench demo as a control.

**Means:** Fix the defects in place. Stack the existing toast. Share one icon-name reader. Extend the motion token only where it is missing (KTD1, KTD3, KTD5).

**Product authority:** The review in this session is the product source. It rejected new message, overlay, and table components.

**Execution:** Code in `packages/webkit`, `packages/webkit-cli`, and `packages/webkit-mcp`.

**Finish:** The implementer completes U1 through U8 in this repo.

**Open blockers:** None.

## Product Contract

### Summary

Toasts stack. The hover card stays open while focus is inside it. The tooltip is hidden from assistive tech until it is shown, and it names the control it describes. A read-only rating stays in the accessibility tree. Previous, next, and expand arrows mirror in a right-to-left page. The catalog records each event's detail, drops the workbench demo, and the theme text tells an agent how to replace built-in words. Popover, context menu, command palette, and tooltip use the same motion token the dialog already uses.

### Problem Frame

Two toasts occupy the same corner. The hover card closes when focus leaves its trigger, so the keyboard cannot reach the card. The tooltip text is always exposed, and the control it describes is not linked to it. A read-only rating uses `disabled`, so the score is skipped. Left and right arrows do not flip when the page direction is right to left. The MCP tool's text reply omits attributes and events. Event payloads are not a field the tools can return. The workbench demo is listed next to real controls. The grid view is typed as `any`. Icon names are scraped twice with a parser that stops at the first `]`.

### Key Decisions

- **Do not add a toast element, and do not remove `wk-data-table`, `wk-status-banner`, or `wk-hover-card`.** (session-settled: user-approved — chosen over more components and over deleting the overlapping ones: the review said stop growing them and keep them while pages still use them.) Governs R8.
- **Do not delete kit glyphs.** Research found the packaged 24 names and the 17 kit names share nothing. Deleting kit glyphs would remove calendar, copy, and the rest. Governs R8.

### Requirements

- R1. Two open toasts sit at different offsets from the bottom corner and move up when one closes.
- R2. Focus can move from the hover-card trigger into the card and the card stays open. Escape closes it and returns focus to the trigger.
- R3. A closed tooltip is `aria-hidden`. When it is shown, the slotted control has `aria-describedby` pointing at the tip.
- R4. A read-only rating is not `disabled`. It exposes `aria-disabled` and does not change when activated.
- R5. In a right-to-left page, previous, next, year, and expand arrows that use a left or right chevron are mirrored. Up and down chevrons stay as they are.
- R6. `wk component get` and MCP `get-component` text include attributes and each event's detail. `wk theme show` and `get-theme` mention `registerMessages`.
- R7. `wk-workbench` stays a component and a Storybook story. It is absent from `componentCatalog`.
- R8. No new message, overlay, or table component. No kit glyph is removed. `packages/webkit/STRUCTURE.md` says not to grow `wk-data-table`, `wk-status-banner`, or `wk-hover-card`.

### Scope Boundaries

Menu, dialog, and drawer already animate with `--wk-motion`. This plan does not restyle them. Tree and grid expand arrows are in R5 because they use the same left and right chevrons. Sort arrows are vertical and stay. CSV and PDF labels in the grid stay as they are.

### Outstanding Questions

None.

## Planning Contract

### Key Technical Decisions

- KTD1. `wk-toast` registers itself while open and sets its own bottom offset from that order. A new `wk-toaster` tag would leave an unwrapped toast on the old corner. Governs R1.
- KTD2. Hover-card close listens to `focusout` on the host. If `relatedTarget` is inside the host, it stays open. Governs R2.
- KTD3. Tooltip visibility is a host state, not only `:hover` in CSS, so `aria-hidden` matches what is painted. Governs R3.
- KTD4. `grid-view.ts` takes a `GridHost` interface instead of `any`. Methods on `WkDataGrid` stay private. The class passes itself through one assertion at the call into the view. Governs the typecheck in U5.
- KTD5. Directional icons get a `dir` class. `:host(:dir(rtl)) .dir` uses `scaleX(-1)`. Governs R5.
- KTD6. `ComponentDoc.events` becomes `{ name, detail }[]`. `detail` is the object the component dispatches, or `none`. The CLI and the MCP server both print that field. Governs R6.
- KTD7. `appIconNames` is imported. The packaged registry is still read from disk, because importing `@sh-webplatform/icons` defines elements. One bracket-matching reader lives in `packages/webkit/src/icons/read-name-list.ts` and is not exported from the kit entry. CLI and MCP both import it. Governs the icon half of R6's tooling and R8.
- KTD8. Popover, context menu, command palette, and tooltip copy the dialog's `@starting-style` plus `--wk-motion`. Governs the motion sentence in the Summary.

### Assumptions

`dir="rtl"` on the component host is enough for `:host(:dir(rtl))` in the test runner. Document direction inherits, so a page that sets `dir` on `html` reaches the same selector.

### Sequencing

U1 through U5 are independent. U6 and U7 share `packages/webkit/src/catalog.ts`, so U6 lands before U7. U8 is independent.

## Implementation Units

| U-ID | Title | Files | Depends on |
|---|---|---|---|
| U1 | Stack toasts | `wk-toast.ts`, `wk-toast.css` | none |
| U2 | Keep hover card open | `wk-hover-card.ts` | none |
| U3 | Hide tooltip until shown | `wk-tooltip.ts`, `wk-tooltip.css` | none |
| U4 | Read-only rating | `wk-rating.ts` | none |
| U5 | Type the grid view | `grid-view.ts`, `wk-data-grid.ts` | none |
| U6 | Catalog events and workbench | `catalog.ts`, `execute.ts`, `webkit-mcp/index.ts`, `STRUCTURE.md` | none |
| U7 | One icon-name reader | `read-name-list.ts`, `webkit-cli/src/icons.ts`, `webkit-mcp/icon-names.ts` | U6 |
| U8 | Mirror arrows and extend motion | pagination, calendar, carousel, tree, grid view, popover, context menu, command palette, tooltip CSS | U5 |

### U1. Stack toasts

**Goal:** R1.

**Files:** `packages/webkit/src/components/layout/wk-toast/wk-toast.ts`, `packages/webkit/src/styles/components/wk-toast.css`, `packages/webkit/test/layout/wk-toast.test.ts`.

**Approach:** A module list holds open toasts in insertion order. On open and close, each open toast writes `--wk-toast-slot` from its index. CSS bottom is `calc(var(--wk-space-4) + var(--wk-toast-slot, 0) * 5.5rem)`. Disconnect removes the toast from the list. `right` stays the physical corner.

**Test scenarios:**
- One open toast has slot 0.
- A second open toast has slot 1 and a larger computed `bottom`.
- Closing the first moves the remaining toast to slot 0.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-toast.test.ts` from `packages/webkit`.

### U2. Keep hover card open

**Goal:** R2.

**Files:** `packages/webkit/src/components/layout/wk-hover-card/wk-hover-card.ts`, `packages/webkit/test/layout/wk-hover-card.test.ts`.

**Approach:** Replace the trigger `blur` handler with `focusout` on the host. Stay open when `relatedTarget` is contained by the host. Escape sets `open` false and focuses the trigger. Pointer enter and leave stay as they are.

**Test scenarios:**
- Focus on the trigger still opens the card after the delay.
- Moving focus to a button in the slot leaves `open` true.
- Escape sets `open` false and the trigger is the active element.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-hover-card.test.ts` from `packages/webkit`.

### U3. Hide tooltip until shown

**Goal:** R3.

**Files:** `packages/webkit/src/components/layout/wk-tooltip/wk-tooltip.ts`, `packages/webkit/src/styles/components/wk-tooltip.css`, `packages/webkit/test/layout/wk-tooltip.test.ts`.

**Approach:** The host tracks pointer and focus. The tip is `aria-hidden` while closed. On slot change, each assigned element gets `aria-describedby` set to the tip id. CSS shows the tip from the open state. The existing reduced-motion rule stays, and the transition uses `--wk-ease` and `--wk-motion` so U8 does not edit this file twice.

**Test scenarios:**
- Before interaction the tip is `aria-hidden="true"`.
- After focus enters the slotted button, the tip is not hidden and the button's `aria-describedby` matches the tip id.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-tooltip.test.ts` from `packages/webkit`.

### U4. Read-only rating

**Goal:** R4.

**Files:** `packages/webkit/src/components/layout/wk-rating/wk-rating.ts`, `packages/webkit/test/layout/wk-rating.test.ts`.

**Approach:** Drop `?disabled`. Set `aria-disabled` on each star when `readonly` is set, and `aria-readonly` on the radiogroup. `choose` already returns early.

**Test scenarios:**
- `readonly` leaves `disabled` absent, sets `aria-disabled="true"`, and a click leaves `value` unchanged.
- A writable rating still changes `value` on click.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-rating.test.ts` from `packages/webkit`.

### U5. Type the grid view

**Goal:** The grid view is checked by the type checker.

**Files:** `packages/webkit/src/components/layout/wk-data-grid/grid-view.ts`, `packages/webkit/src/components/layout/wk-data-grid/wk-data-grid.ts`.

**Approach:** Replace `type GridView = any` with an interface of the members the view reads and calls. The class method that calls the view asserts `this` to that interface once. Do not widen private methods to public. Do not export the interface from the package index.

**Test scenarios:**
- `pnpm exec tsc -p tsconfig.json --noEmit` from `packages/webkit` passes.
- Existing `test/layout/wk-data-grid.test.ts` still passes.

**Verification:** Those two commands.

### U6. Catalog events and workbench

**Goal:** R6 and R7, plus the STRUCTURE sentence in R8.

**Files:** `packages/webkit/src/catalog.ts`, `packages/webkit-cli/src/execute.ts`, `packages/webkit-cli/src/cli.test.ts`, `packages/webkit-mcp/index.ts`, `packages/webkit/STRUCTURE.md`.

**Approach:** Change `events` to `{ name, detail }[]`. Read each component's `CustomEvent` detail and record that shape, or `none`. CLI text prints `name  detail`. MCP `get-component` text includes the attribute lines and the event lines, and its output schema matches the new event shape. Add one sentence to `themeGuide.notes`: built-in words change through `registerMessages` from `@sh-webplatform/webkit`. Delete the `wk-workbench` catalog entry. Under Elements in `STRUCTURE.md`, say `wk-data-table`, `wk-status-banner`, and `wk-hover-card` stay for current pages and are not extended.

**Test scenarios:**
- `wk component get wk-menu` text includes `wk-select` and `{ value }`.
- `wk component list` text does not include `wk-workbench`.
- `wk theme show` text includes `registerMessages`.
- MCP `get-component` text for `wk-button` includes an attribute name and an event name.

**Verification:** `pnpm --filter @sh-webplatform/webkit-cli test` from the repo root. MCP has no test runner; cover its text by exporting the formatter or by asserting the same catalog fields the handler prints. Prefer a pure function both the handler and a CLI-adjacent test can call only if the MCP package already has a test script. Otherwise assert the handler's text construction with a node check that imports the catalog the same way the server does.

### U7. One icon-name reader

**Goal:** CLI and MCP share one reader. The reader does not stop at the first `]`.

**Files:** `packages/webkit/src/icons/read-name-list.ts`, `packages/webkit-cli/src/icons.ts`, `packages/webkit-mcp/icon-names.ts`, `packages/webkit-cli/src/cli.test.ts`.

**Approach:** Import `appIconNames`. Read `generatedIconNames` with a scanner that skips brackets inside strings. Do not add the file to `packages/webkit/src/index.ts`. Delete the duplicated `readStringList` from both packages.

**Test scenarios:**
- A fixture string whose array contains `"]"` still returns the names after that string.
- `wk icon get calendar` still reports source `app`.
- `wk icon get check` still reports source `packaged`.

**Verification:** `pnpm --filter @sh-webplatform/webkit-cli test`.

### U8. Mirror arrows and extend motion

**Goal:** R5 and KTD8.

**Files:** `packages/webkit/src/components/layout/wk-pagination/wk-pagination.ts`, `packages/webkit/src/components/layout/wk-calendar/wk-calendar.ts`, `packages/webkit/src/components/layout/wk-carousel/wk-carousel.ts`, `packages/webkit/src/components/layout/wk-tree/wk-tree.ts`, `packages/webkit/src/components/layout/wk-data-grid/grid-view.ts`, and the CSS files `wk-pagination.css`, `wk-calendar.css`, `wk-carousel.css`, `wk-tree.css`, `wk-data-grid.css`, `wk-popover.css`, `wk-context-menu.css`, `wk-command-palette.css`.

**Approach:** Add class `dir` on left and right chevron icons only. One rule per stylesheet: `:host(:dir(rtl)) .dir { transform: scaleX(-1); }`. Popover, context menu, and command palette panels get the dialog's `@starting-style` opacity and translate tied to `--wk-motion`, plus a transition on opacity and transform. Tooltip motion is already in U3.

**Test scenarios:**
- With `dir="rtl"` on `wk-pagination`, the previous icon's computed transform is a mirror.
- With `dir="ltr"`, that transform is `none`.
- Popover, context menu, and command palette stylesheets contain `--wk-motion`. This can be a source assertion in an existing test or a one-line read during verification. Prefer a pagination behavior test over a CSS snapshot for the other three.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-pagination.test.ts test/layout/wk-calendar.test.ts test/layout/wk-carousel.test.ts test/layout/wk-tree.test.ts` from `packages/webkit`.

## Verification Contract

From `packages/webkit`:

```bash
pnpm exec tsc -p tsconfig.json --noEmit
npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-toast.test.ts test/layout/wk-hover-card.test.ts test/layout/wk-tooltip.test.ts test/layout/wk-rating.test.ts test/layout/wk-pagination.test.ts test/layout/wk-data-grid.test.ts
```

From the repo root:

```bash
pnpm --filter @sh-webplatform/webkit-cli test
```

Storybook is already the docs surface. After the toast, hover card, tooltip, rating, and pagination changes, confirm those stories in the browser: two toasts do not overlap, the hover card accepts focus inside, the tooltip stays visually hidden until hover or focus, and a right-to-left pagination mirrors the arrows.

## Definition of Done

- R1 through R8 hold.
- U1 through U8 verification commands pass.
- `wk-workbench` still renders in its story and in `packages/webkit/test/smoke/components.test.ts`.
- No kit glyph was removed, and no new `wk-*` tag was added.
- Abandoned experiments are not left in the diff.
