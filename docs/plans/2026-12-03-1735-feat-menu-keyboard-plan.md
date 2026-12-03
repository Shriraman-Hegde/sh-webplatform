---
title: Menu keyboard - Plan
type: feat
date: 2026-12-03
topic: menu-keyboard
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Menu keyboard - Plan

## Goal Capsule

**Objective:** A person can open the action menu and the application menu bar from the keyboard, move through every row including disabled ones, and land back on the control that opened the menu.

**Means:** One keyboard contract on `wk-menu` and `wk-menubar`. Commands and separators are different item shapes. The menu bar reports which menu was chosen.

**Product authority:** This plan covers those two controls. Context menus, nested submenus, and real shortcut execution are out of scope.

**Execution:** Code in `packages/webkit`.

**Finish:** The implementer completes U1, U2, and U3 in this repo.

**Open blockers:** None.

## Product Contract

### Summary

Both menus start closed. Keys open them, move through rows, and close them back onto the trigger. A disabled row can be reached and is not chosen. The menu bar has one tab stop and does not switch menus when the pointer moves.

### Problem Frame

The menus open and close, and a screen reader sees a button, a menubar, and a menu. Enter and Tab do not follow the menu pattern. Disabled rows are skipped. The menu bar has a tab stop on every title and switches on hover. Choosing Copy does not say which menu it came from.

### Key Decisions

- **Keys open onto an enabled row.** Enter, Space, and Arrow Down open and focus the first enabled row. Arrow Up opens onto the last enabled row. Later arrows may stop on a disabled row. (session-settled: user-approved — chosen over leaving focus on the trigger: the review asked for the menu pattern.) Governs R1, R2.
- **Tab and Escape close onto the opener.** (session-settled: user-approved — chosen over leaving the menu open while tabbing through rows.) Governs R1, R2.
- **The pointer does not switch menus.** (session-settled: user-approved — chosen over hover-switch: the review asked for click and keys only.) Governs R2.
- **A disabled row stays in the sequence.** It uses `aria-disabled` and does not emit `wk-select`. (session-settled: user-approved — chosen over skipping disabled rows.) Governs R3.
- **The menu bar event names its menu.** Detail is `{ menu, value }`. `wk-menu` stays `{ value }`. (session-settled: user-approved — chosen over a value-only event.) Governs R4.
- **A checked command is a radio in its group.** The author owns `checked`. Only Enter, Space, and click select it, then the menu closes. If several in a group are checked, the first one shows as checked. (session-settled: user-approved — chosen over the component mutating `items`.) Governs R5.
- **The slot is extra content.** `wk-menu` does not write a role onto slotted buttons. Arrows ignore them unless the author already set `role="menuitem"`. A slotted button click still emits `{ value }`. (session-settled: user-approved — chosen over rewriting light DOM.) Governs R6.

### Actors

- A1. The person opening a menu from the keyboard or a pointer.
- A2. The page that listens for `wk-select`.

### Requirements

- R1. `wk-menu` starts closed. Enter, Space, and Arrow Down open it and focus the first enabled row. Arrow Up opens onto the last enabled row. Arrows, Home, and End move through every row, including disabled rows. A letter moves to the next label that starts with it, without activating it. Tab and Escape close it and focus the trigger. Choosing an enabled row emits `{ value }`, closes, and focuses the trigger.
- R2. `wk-menubar` starts closed and has one tab stop. Left and Right move between top items. Enter, Space, Arrow Down, and Arrow Up open the focused top item onto its first or last enabled row. With a menu open, Left and Right open the neighbor the same way, or focus that top item when it has no enabled row. A letter matches top labels when closed and the open menu's labels when open. Tab and Escape close onto the top item that was open. The pointer does not switch menus.
- R3. A disabled row is announced disabled, remains in the arrow sequence, and does not emit `wk-select`.
- R4. The menu bar emits `{ menu, value }` with that menu's id. `wk-menu` emits `{ value }`.
- R5. A command may set `group` and `checked`. Those commands are radios. One checked radio shows per group. Choosing one emits and closes. The component does not change the author's `checked` flags.
- R6. A separator is `{ type: "separator" }` and is not a command. `{ separator: true }` still renders a separator. Slotted buttons are not given a role by the component.
- R7. Menu bar triggers are at least the standard control height, with at least 0.5rem between them. Long labels truncate. The shortcut is visible, excluded from the accessible name, and set as `aria-keyshortcuts`.

### Scope Boundaries

In scope: `wk-menu`, `wk-menubar`, their stories, tests, and catalog lines.

Out of scope: nested submenus, executing shortcuts, context menu changes, and changing `wk-select` on other components.

### Assumptions

- The authored `shortcut` string is copied into `aria-keyshortcuts` as written.
- An open menu with no enabled row stays open. Escape and a click outside close it.
- Each menu panel id is unique per instance.

## Planning Contract

### Key Technical Decisions

- KTD1. Disabled rows use `aria-disabled` instead of the `disabled` attribute, so they can take focus. Governs R3.
- KTD2. The menu bar keeps the roving tab stop in component state and does not listen for `mouseenter`. Governs R2.
- KTD3. Placement, popover `manual`, and click-outside stay as they are. Governs R1, R2.

### Sequencing

U1 lands the action menu. U2 lands the menu bar on that same item shape. U3 updates stories, catalog text, and the tests those units name.

## Implementation Units

### U1. Action menu keyboard

**Goal:** `wk-menu` follows R1, R3, R4, R5, and R6.

**Requirements:** R1, R3, R4, R5, R6, R7 for shortcut naming on its rows.

**Dependencies:** None.

**Files:**
- `packages/webkit/src/components/layout/wk-menu/wk-menu.ts`
- `packages/webkit/src/styles/components/wk-menu.css`
- `packages/webkit/test/layout/wk-menu.test.ts`

**Approach:**
- Give the panel a unique id.
- Open from Enter, Space, Arrow Down, and Arrow Up onto an enabled row.
- Move arrows through every row. Tab and Escape close onto the trigger. Choosing does the same.
- A letter wraps to the next matching label and does not activate.
- Do not write roles onto slotted buttons. Include a slotted button in the arrow list only when it already has `role="menuitem"`.
- Render `group` as `menuitemradio`. Show only the first checked radio in a group.

**Patterns to follow:** `packages/webkit/src/components/layout/wk-context-menu/wk-context-menu.ts` for arrow movement and Escape.

**Test scenarios:**
- Click Edit. The event value is `edit`, the menu closes, and focus is on the trigger.
- A disabled Remove has `aria-disabled`, a click does not emit, and the menu stays open.
- Arrow Down from the trigger focuses Edit.
- A letter `c` from Edit focuses Copy when those labels exist.
- Tab while open closes the menu and focuses the trigger.
- A slotted Copy button click emits `copy` and the component does not set its role.
- Two radios in one group with both checked show only the first as checked.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-menu.test.ts` from `packages/webkit`.

### U2. Menu bar keyboard

**Goal:** `wk-menubar` follows R2, R3, R4, R5, and R7.

**Requirements:** R2, R3, R4, R5, R7.

**Dependencies:** U1 item shape.

**Files:**
- `packages/webkit/src/components/layout/wk-menubar/wk-menubar.ts`
- `packages/webkit/src/styles/components/wk-menubar.css`
- `packages/webkit/test/layout/wk-menubar.test.ts`

**Approach:**
- One top item has `tabindex="0"`. Left and Right move that stop.
- Remove pointerenter switching.
- Enter and Space open the focused top item onto its first enabled row.
- With a menu open, Left and Right open the neighbor onto its first enabled row, or focus that top item when none are enabled.
- Tab and Escape close onto the top item that was open.
- A letter matches top labels when closed and item labels when open.
- Emit `{ menu, value }`.
- Triggers use `--wk-control-h` and a `--wk-space-2` gap. Labels truncate. Shortcuts are `aria-hidden` and `aria-keyshortcuts`.

**Patterns to follow:** U1 for rows, radios, and separators.

**Test scenarios:**
- Choosing New in File emits `{ menu: "file", value: "new" }` and closes.
- Redo is `aria-disabled`. Clicking it does not emit. A separator is not a menuitem.
- Arrow Down opens File on New. Arrow Right opens Edit.
- Only the first top item is in the tab order until an arrow moves the stop.
- Pointer enter on Edit while File is open leaves File open.

**Verification:** `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-menubar.test.ts` from `packages/webkit`.

### U3. Stories and catalog

**Goal:** The docs show the closed menus, a separator, a radio group, and the event the page receives.

**Requirements:** R4, R5, R6.

**Dependencies:** U1, U2.

**Files:**
- `packages/webkit/stories/layout/wk-menu.stories.ts`
- `packages/webkit/stories/layout/wk-menubar.stories.ts`
- `packages/webkit/src/catalog.ts`

**Approach:**
- Stories start closed. Separators use `type: "separator"`. View uses a radio group with one checked item.
- Catalog text names the event details and the item fields.

**Test scenarios:**
- Test expectation: none — story and catalog copy. Behavior is covered by U1 and U2.

**Verification:** Open the Menu and Menu Bar docs. Both start closed. Opening View shows one checked radio.

## Verification Contract

From `packages/webkit`:

- `npx web-test-runner --config web-test-runner.config.mjs test/layout/wk-menu.test.ts test/layout/wk-menubar.test.ts`

Both Storybook docs pages start with the menus closed. Opening from the keyboard lands on an enabled row. Tab returns to the opener.

## Definition of Done

- U1, U2, and U3 are complete.
- The test command above passes.
- Disabled rows can take focus and do not emit.
- The menu bar does not switch on pointer enter.
