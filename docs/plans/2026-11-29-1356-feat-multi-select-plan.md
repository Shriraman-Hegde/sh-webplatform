---
title: Multi-select - Plan
type: feat
date: 2026-11-29
topic: multi-select
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Multi-select - Plan

## Goal Capsule

**Objective:** A person can choose several known options, see each chosen label as a chip, and have the control post those option ids in list order.

**Means:** A new form control (Key Decision: The control is new).

**Product authority:** This plan covers that control. A list filter, values that are not options, a collapsed chip face, surrounding-form submit, and the other combo ideas are not active scope.

**Execution:** Code in `packages/webkit`. Select and the tag field stay as they are.

**Finish:** The implementer completes U1, U2, and U3 in this repo.

**Open blockers:** None. Stop if an option id must contain a comma, or if option order cannot be kept without changing select or the tag field.

---

## Product Contract

Product Contract unchanged.

### Summary

A new form control shows the chosen labels as chips, in the order those options appear in the list. The list stays open while the person adds and removes ids. The posted string is those ids joined by commas in that same order.

### Problem Frame

`wk-select` holds one id. When that id matches nothing, the trigger still paints the first option's label and the named value posts the unmatched string. `wk-tag-field` paints free strings and posts those same strings joined by commas. A page that needs several labeled options has to keep a list, a set of chips, and a join in agreement. Those pieces drift: the chip text, the posted ids, and an empty face that looks chosen.

### Key Decisions

- **The control is new.** Select posts one id. The tag field posts the chip text itself. (session-settled: user-directed — chosen over a flag on select and a mode of the tag field: the closed face and the posted ids are a different value.) Governs R1.
- **The list stays open across picks.** (session-settled: user-directed — chosen over closing after each pick: several ids can change in one open.) Governs R4, R5.
- **A second click removes the id.** (session-settled: user-directed — chosen over removal only from the chip: the open list and the chips edit the same set.) Governs R4, R6.
- **Order follows the options list.** (session-settled: user-directed — chosen over pick order: the posted string does not depend on which id was clicked last.) Governs R1, R7.
- **An empty control shows no chips.** (session-settled: user-approved — chosen over painting the first option: the user confirmed the empty face posts an empty string.) Governs R2.
- **Backspace follows that same order.** (session-settled: user-approved — chosen over removing the most recently clicked id: the user confirmed Backspace removes the last chip in option order.) Governs R7.

<!-- ce-section: work-relationships -->

### How This Work Fits Together

This plan covers the multi-select control. The list below is the current understanding of nearby work, not a roadmap. A later plan may revise it.

- Type-to-filter on this control. Depends on this control. Can be a later flag.
- A surrounding form's submit including this field. Can proceed independently of this control. Shares the gap `wk-select` and `wk-tag-field` already have: the named value lives inside the control.
- A query field, a filter and empty placeholder on select, and create and strict match on the combobox. Can proceed independently of this control.

### Actors

- A1. The person choosing options.
- A2. The page that reads the posted string and the change notice.

### Requirements

**Closed value**

- R1. The control posts the chosen option ids joined by commas, in options-list order, and shows one chip per chosen label in that same order. An option id does not contain a comma.
- R2. When no id is chosen, the closed face shows no chip and the posted string is empty. The first option is not shown as chosen.
- R3. Each option has an id and a label, and may have an icon. The open list shows the icon when the option has one. The chip shows the label.

**Editing**

- R4. While the list is open, a click adds an unchosen id or removes a chosen id, and the list stays open.
- R5. The list closes on Escape, on a click outside, and on the trigger. Closing leaves the chosen ids unchanged.
- R6. Removing a chip removes that id.
- R7. Backspace on the focused control removes the last chip in the order from R1. This control has no text draft.
- R8. Enter and Space on the active option toggle that id and leave the list open. Arrow keys move the active option.
- R9. When the control is disabled, the person cannot add an id, remove an id, or move the active option.

**Notice**

- R10. When the person adds or removes an id, the control emits a change notice whose value equals the posted string from R1 and which includes the chosen ids as a list. The notice does not fire when the set is unchanged.

### Key Flows

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: trigger
  Open --> Open: click toggles one id
  Open --> Closed: Escape, outside click, or trigger
```

- F1. Add several ids in one open.
  - **Trigger:** A1 opens the list and chooses two options that are not yet chosen.
  - **Covers R1, R4, R10.**
  - The list stays open after the first choice. Chips appear in option order. The posted string and the notice use that same order.
- F2. Remove from the list.
  - **Trigger:** A1 clicks a chosen option while the list is open.
  - **Covers R4, R6, R10.**
  - That id leaves the chips and the posted string. The list stays open.
- F3. Remove from the chip or the keyboard.
  - **Trigger:** A1 activates a chip's remove control, or presses Backspace while the control is focused.
  - **Covers R6, R7, R10.**
  - The chip remove drops that id. Backspace drops the last chip in option order.
- F4. Close without a further edit.
  - **Trigger:** A1 presses Escape, clicks outside, or uses the trigger.
  - **Covers R5.**
  - The list closes. The chips and the posted string stay as they were.

### Acceptance Examples

- AE1. Options are Ada `a`, Grace `g`, and Lin `l`, and nothing is chosen. The closed face has no chip. The posted string is empty. Ada's label is not shown as a choice. Covers R2.
- AE2. A1 opens the list and chooses Lin, then Ada. The chips read Ada, then Lin. The posted string is `a,l`. The list is still open. Covers R1, R4.
- AE3. From AE2, A1 clicks Ada in the open list. The Ada chip is gone. The posted string is `l`. The list is still open. Covers R4, R6.
- AE4. Grace and Lin are chosen. The chips read Grace, then Lin, and the posted string is `g,l`. Backspace removes Lin. The posted string is `g`. Covers R7.
- AE5. From AE2, A1 presses Escape. The list closes. The chips still read Ada, then Lin, and the posted string is still `a,l`. Covers R5.
- AE6. The control is disabled with Ada chosen. Click, chip remove, and Backspace leave the chip and the posted string unchanged. Covers R9.
- AE7. Ada is already the only choice, and A1 chooses Ada again. The set is unchanged, and no change notice fires. Choosing Grace fires one notice whose value is `a,g` and whose id list is `a`, then `g`. Covers R10.

### Scope Boundaries

- The open list does not filter by typed text.
- The person cannot commit a value that is not in the options.
- Extra chips are not collapsed behind a count.
- This plan does not make a surrounding form's submit include the field. The control still exposes a name the way select and the tag field do.
- Nearby controls stay outside this plan, per How This Work Fits Together.

### Dependencies / Assumptions

- Option ids are unique within one control. Two options with the same id would make a click ambiguous.
- The change notice uses the same event name stored form fields already use, `wk-change`. Per R1, an option id does not contain a comma.

### Sources / Research

- `packages/webkit/src/components/form/wk-select/wk-select.ts` closes the list when an option is chosen, paints `options[0]` when the value matches nothing, posts `this.value`, and emits `wk-change` with `detail.value` only when the value changes.
- `packages/webkit/src/components/form/wk-tag-field/wk-tag-field.ts` posts `tags.join(",")` and Backspace on an empty draft removes the last tag.
- `packages/webkit/src/catalog.ts` states that a removable `wk-chip` fires `wk-remove` and the host removes the element.
- `packages/webkit/src/components/layout/wk-data-grid/wk-data-grid.ts` emits a filter notice whose `value` is the selected tokens joined by commas and whose `values` is that list.
- `packages/webkit/src` has no form-associated custom element. A light-DOM form does not submit the shadow `name` on select or the tag field.

---

## Planning Contract

### Key Technical Decisions

- KTD1. The tag is `wk-multi-select`, class `WkMultiSelect`. It joins the shared field contract in `packages/webkit/STRUCTURE.md` (`name`, `size`, `hint`, `message`, `disabled`, `error`) and takes select's `placement` (`bottom`, `top`, `start`, `end`) and `hoist`. Options are select's `{ value, label, icon? }`. The control has no leading icon. (session-settled: user-approved — chosen over a field suffix: the user confirmed the tag sits beside select.)
- KTD2. The closed face is a box, then one chip per chosen label, then one trigger button. The label's `for` points at that button. Chip remove buttons are siblings of the trigger, not inside it and not inside the label. Chips are painted in this control's own sheet, following the tag field's tag markup. `wk-chip` is not used: it has no disabled state, and `wk-remove` carries no id. Menu rules follow `packages/webkit/src/styles/components/wk-select.css`. Chip rules follow `packages/webkit/src/styles/components/wk-tag-field.css`. Parts are `control` on the box, `trigger`, `menu`, and `option`. (session-settled: user-approved — chosen over reusing the standalone chip: the user confirmed this control draws its own chips.)
- KTD3. The setter stores tokens. An empty string stores an empty list, not the result of splitting `""`. At render, ids are ordered by their index in `options` before chips, the posted string, Backspace, and the event list (R1). While `options` is empty, those tokens stay, the posted string is their join, and no chip is painted. Once `options` is non-empty, an id that is not an option is omitted from the chips, the posted string, `.value`, and the event list, and that omission does not emit `wk-change`. Match with exact equality. Duplicate ids collapse to one. (session-settled: user-approved — chosen over keeping an id that is not an option: the user confirmed those ids drop out once options are present.)
- KTD4. `.value` is the posted string and is not reflected. There is no public array property. `wk-change` detail is `{ value, values }`, with `values` a copy of the resolved ids in option order (R1, R10). The event bubbles and is composed. Assigning the property does not emit. The hidden input is rendered only when `name` is set, and its value is that same string.
- KTD5. The list copies select's pointer model and does not copy its close-on-choose. Each option is an `li`. Mousedown on the menu prevents default so focus stays on the trigger. A document pointerdown closes only when the event path does not include the host. Enter and Space toggle the active option only while the list is open, and they prevent the button's click. While closed, those keys do not toggle; the button click opens the list. ArrowDown, and opening by click, set the active index to the first chosen option, or `0` when none are chosen. ArrowUp from closed opens on the last option. Arrows clamp. Home and End move to the ends while the list is open. An empty option list does not move or toggle. The listbox is `aria-multiselectable`. `aria-selected` is true only for chosen ids. The active row is marked the way select marks it, and that mark is not a choice. (session-settled: user-approved — chosen over toggling while the list is closed: the user confirmed choosing keys work only while the list is open.)
- KTD6. Becoming disabled closes the list and disables the trigger and every chip button (R9). Backspace, arrows, Enter, and Space are handled on the trigger only (R7, R8). Escape is handled on the host, closes the list, and does not change ids (R5). Activating a chip removes that id and leaves the list's open state as it was (R6).

### High-Level Technical Design

The face is one field. The trigger owns the keyboard. Chips sit beside it so a remove button is not inside a button.

```mermaid
flowchart TB
  field[Label and field notes]
  box[Box]
  chips[Chip and remove for each chosen label]
  trigger[Trigger button]
  menu[Option menu]
  field --> box
  box --> chips
  box --> trigger
  trigger --> menu
```

The page sets a string. The control stores tokens, then resolves them against the option list.

```mermaid
flowchart TB
  set[Page sets value]
  store[Store tokens]
  opts{Options present?}
  keep[Keep tokens and post their join]
  resolve[Keep matching ids in option order]
  out[Chips, posted string, and event list]
  set --> store --> opts
  opts -->|no| keep
  opts -->|yes| resolve --> out
```

Disabled forces the list closed. Toggle, chip remove, and Backspace do not.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: trigger, Enter, Space, or arrow
  Open --> Open: click, Enter, or Space toggles one id
  Open --> Open: chip remove or Backspace
  Closed --> Closed: chip remove or Backspace
  Open --> Closed: Escape, outside click, trigger, or disabled
```

### Sequencing

U1 adds the tag, the closed value, and the docs a page needs to find the control. U2 adds the open list, toggle, and `wk-change`. U3 adds chip remove, Backspace, and disabled. Do not change `wk-select` or `wk-tag-field`.

### Output Structure

```text
packages/webkit/src/components/form/wk-multi-select/
  wk-multi-select.ts
  index.ts
packages/webkit/src/styles/components/wk-multi-select.css
packages/webkit/stories/form/wk-multi-select.stories.ts
packages/webkit/test/form/wk-multi-select.test.ts
```

U1 also edits `packages/webkit/src/components/index.ts`, `packages/webkit/src/catalog.ts`, and `packages/webkit/STRUCTURE.md`.

### Risks & Dependencies

- Select closes when an option is chosen and paints `options[0]` when `value` matches nothing. Copying either fails R2 or R4.
- Select's suite and the tag field's suite can treat the only button as the control. This face has a trigger and a remove button per chip. Tests address the trigger by its part.
- A light-DOM form still does not submit the shadow `name`. That gap is shared with select and the tag field and stays out of this plan.
- R1 forbids a comma inside an option id. The posted string is a join with no escape.

### Sources

- `packages/webkit/src/components/form/field-notes.ts` supplies the shared field properties. Select does not use them. Combobox and the tag field do.
- `packages/webkit/STRUCTURE.md` lists the shared field attributes and states that select and combobox take `placement` and `hoist`.
- `packages/webkit/src/components/layout/wk-chip/wk-chip.ts` fires `wk-remove` with no id and uses the accessible name `Remove`. No form control renders it.
- `packages/webkit/src/components/form/wk-select/wk-select.ts` chooses only while open, calls `preventDefault` on Enter and Space, and keeps focus on the trigger by preventing default on menu mousedown.
- `packages/webkit/src/catalog.ts` is what the CLI and MCP read. A new tag needs an entry there and a barrel export from `packages/webkit/src/components/index.ts`.

---

## Implementation Units

### U1. Closed value

- **Goal:** A page can place `wk-multi-select`, set options and a value, and read chips and a posted string with the list still closed.
- **Requirements:** R1, R2, R3. KTD1, KTD2, KTD3.
- **Dependencies:** None.
- **Files:**
  - `packages/webkit/src/components/form/wk-multi-select/wk-multi-select.ts`
  - `packages/webkit/src/components/form/wk-multi-select/index.ts`
  - `packages/webkit/src/styles/components/wk-multi-select.css`
  - `packages/webkit/src/components/index.ts`
  - `packages/webkit/src/catalog.ts`
  - `packages/webkit/STRUCTURE.md`
  - `packages/webkit/stories/form/wk-multi-select.stories.ts`
  - `packages/webkit/test/form/wk-multi-select.test.ts`
- **Approach:**
  - Register the element the way other form controls register, and export it from the form barrel.
  - Apply KTD1, KTD2, and KTD3 on the closed face. The open menu can be absent until U2.
  - Add a catalog entry and the form lists in `packages/webkit/STRUCTURE.md`, including the shared field table and the `form/` element list.
  - Add one Storybook overview, title `Form/Multi-select`, with `options` passed as a property.
- **Patterns to follow:** `packages/webkit/src/components/form/wk-tag-field/wk-tag-field.ts` for chips, the hidden input, and field chrome. `packages/webkit/src/components/form/wk-select/wk-select.ts` for the option type and the label pointing at one button. `packages/webkit/stories/form/wk-select.stories.ts` for the story shape.
- **Test scenarios:**
  - Covers AE1. Options are Ada `a`, Grace `g`, and Lin `l`, and `value` is `""`. The closed face has no chip. The posted string is empty. Ada's label is not shown as a choice.
  - Set `value` to `l,a` with those options. The chips read Ada, then Lin. The posted string is `a,l`.
  - Set `value` to `a,g` while `options` is still empty. The posted string stays `a,g` and no chip is painted. After options arrive for Ada, Grace, and Lin, the chips read Ada, then Grace, and the posted string is `a,g`. No `wk-change` fires for that resolve.
  - Set `value` to `a,missing,a` after those options exist. One Ada chip is shown. The posted string is `a`. `missing` is not a chip.
  - With `name="team"` and Ada chosen, the hidden input's value is `a`. With no `name`, that input is absent.
  - An option with an icon does not paint that icon on the chip.
- **Verification:** The empty-face case and the value-before-options case pass. The catalog and `packages/webkit/STRUCTURE.md` name `wk-multi-select`. Select and the tag field are unchanged.

### U2. Open list

- **Goal:** A person can open the list, add and remove ids without closing it, and the control emits a change notice only when the set changes.
- **Requirements:** R1, R3, R4, R5, R8, R10. F1, F2, F4. KTD4, KTD5.
- **Dependencies:** U1.
- **Files:**
  - `packages/webkit/src/components/form/wk-multi-select/wk-multi-select.ts`
  - `packages/webkit/src/styles/components/wk-multi-select.css`
  - `packages/webkit/test/form/wk-multi-select.test.ts`
- **Approach:**
  - Add the menu and apply KTD4 and KTD5.
  - Show an option icon in the list when the option has one (R3).
  - `hoist` paints the menu on the top layer. Without it, the menu is positioned inside the shadow so overflow can clip it, as on select.
- **Patterns to follow:** `packages/webkit/src/components/form/wk-select/wk-select.ts` for the listbox, outside pointerdown, placement, and hoist. Do not copy the line that sets `open` false inside choose.
- **Test scenarios:**
  - Covers AE2. From an empty control, open the list and choose Lin, then Ada. The chips read Ada, then Lin. The posted string is `a,l`. The list is still open.
  - Covers AE3. From that state, click Ada in the open list. The Ada chip is gone. The posted string is `l`. The list is still open.
  - Covers AE5. From the Ada-and-Lin state, press Escape. The list closes. The chips still read Ada, then Lin, and the posted string is still `a,l`. A click outside, and a second press of the trigger, do the same.
  - Covers AE7. Ada is the only choice. Choosing Ada again leaves the set unchanged and fires no `wk-change`. Choosing Grace fires one notice whose `value` is `a,g` and whose `values` are `a`, then `g`.
  - Enter and Space on the active option, while open, toggle that id and leave the list open. Enter and Space while closed open the list and do not choose the first option.
  - Arrow keys move the active option and clamp at the ends. Home and End move to the first and last option while open. The active option is not `aria-selected` unless it is also chosen. Chosen options are `aria-selected`, and the listbox is `aria-multiselectable`.
  - After a click on an option, focus is still on the trigger.
  - An option with an icon shows that icon in the open list.
  - With `hoist`, the menu is on the top layer. Without it, the menu stays in the shadow.
- **Verification:** The add, remove, close, and repeat-choice cases pass. A closed empty control does not gain a chip from Enter or Space.

### U3. Remove and disabled

- **Goal:** A person can remove an id from a chip or with Backspace, and a disabled control refuses every edit.
- **Requirements:** R6, R7, R9. F3. KTD6.
- **Dependencies:** U2.
- **Files:**
  - `packages/webkit/src/components/form/wk-multi-select/wk-multi-select.ts`
  - `packages/webkit/src/styles/components/wk-multi-select.css`
  - `packages/webkit/test/form/wk-multi-select.test.ts`
- **Approach:**
  - Apply KTD6.
  - Chip text is the label only. The remove button's accessible name includes that label.
- **Patterns to follow:** `packages/webkit/src/components/form/wk-tag-field/wk-tag-field.ts` for the remove button and its disabled state. Do not copy the tag field's empty-draft guard. This control has no text draft.
- **Test scenarios:**
  - Covers AE4. Grace and Lin are chosen. The chips read Grace, then Lin, and the posted string is `g,l`. Backspace on the trigger removes Lin. The posted string is `g`. A second Backspace removes Grace. The posted string is empty. Backspace on an empty control does nothing and fires no notice.
  - Activating Lin's remove button, while the list is open, removes Lin, fires one notice whose `value` is `g`, and leaves the list open. The same control, used while closed, removes the id and leaves the list closed.
  - Backspace while a chip's remove button is focused does not remove the last id.
  - Covers AE6. The control is disabled with Ada chosen. Click, chip remove, and Backspace leave the chip and the posted string unchanged. Arrow keys do not move the active option. Setting disabled while the list is open closes it.
  - The disabled trigger and the disabled remove button do not accept a click.
  - The same accessibility assertion select's suite uses passes for an open control with Ada chosen, and for a disabled control with Ada chosen.
- **Verification:** The Backspace order case and the disabled case pass. Chip remove does not close an open list.

---

## Verification Contract

| Check | Command | Proves |
| --- | --- | --- |
| Webkit tests | `pnpm --filter @sh-webplatform/webkit test` | U1–U3 scenarios, and that select and tag-field tests still pass |
| Webkit build | `pnpm --filter @sh-webplatform/webkit build` | The new control typechecks and the package bundle still builds |

The new tests live in `packages/webkit/test/form/wk-multi-select.test.ts`. The runner is the package's existing web test runner, in Chromium.

---

## Definition of Done

- U1, U2, and U3 are complete, and their test scenarios pass.
- The package test and the package build both succeed.
- `wk-select` and `wk-tag-field` are unchanged, including the `wk-change` detail each one already emits.
- The catalog entry, the form lists in `packages/webkit/STRUCTURE.md`, and the Storybook overview all name `wk-multi-select`.
- Abandoned attempt code is not left in the diff.

