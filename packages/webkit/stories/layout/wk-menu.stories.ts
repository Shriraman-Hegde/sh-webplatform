import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-menu/index.js";
import { attr, componentDocs } from "../_helpers.js";

const items = [
  { value: "edit", label: "Edit", icon: "file", shortcut: "⌘E" },
  { value: "copy", label: "Copy", icon: "copy", shortcut: "⌘C" },
  { type: "separator" },
  { value: "remove", label: "Remove", disabled: true },
];

const meta: Meta = {
  title: "Layout/Menu",
  component: "wk-menu",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Action menu. items is { value, label, icon?, shortcut?, disabled?, separator? }[]. A slotted button still works and fires wk-select with its value. Arrow keys move. The menu flips to stay inside the viewport.",
  ),
  args: { label: "Actions", open: false },
  argTypes: {
    label: attr("Trigger label.", { defaultValue: "Actions" }),
    open: attr("Menu is open", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    items: attr("Property: { value, label, icon?, shortcut?, disabled?, separator? }[]", { control: false }),
  },
  render: (args) => html`
    <wk-menu label=${args.label} ?open=${args.open} .items=${items}></wk-menu>
  `,
};

export default meta;
type Story = StoryObj;
export const Overview: Story = {};
