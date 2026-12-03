import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-menubar/index.js";
import { attr, componentDocs } from "../_helpers.js";

const menus = [
  {
    id: "file",
    label: "File",
    items: [
      { value: "new", label: "New record", icon: "file", shortcut: "⌘N" },
      { value: "duplicate", label: "Duplicate", icon: "copy" },
      { type: "separator" },
      { value: "download", label: "Download", icon: "download" },
    ],
  },
  {
    id: "edit",
    label: "Edit",
    items: [
      { value: "undo", label: "Undo", icon: "refresh", shortcut: "⌘Z" },
      { value: "redo", label: "Redo", icon: "refresh", disabled: true },
      { type: "separator" },
      { value: "copy", label: "Copy", icon: "copy", shortcut: "⌘C" },
    ],
  },
  {
    id: "view",
    label: "View",
    items: [
      { value: "list", label: "List", group: "layout", checked: true },
      { value: "board", label: "Board", group: "layout" },
    ],
  },
];

const meta: Meta = {
  title: "Layout/Menu Bar",
  component: "wk-menubar",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Menu bar. menus is { id, label, items }[]. An item is { value, label, icon?, shortcut?, disabled?, separator? }[]. Arrow keys move. With a menu open, moving across the bar switches it. The menu flips to stay inside the viewport.",
  ),
  argTypes: {
    label: attr("Accessible name"),
    menus: attr("Property: menu definitions", { control: false }),
    open: attr("Open menu id", {
      control: "select",
      options: ["", "file", "edit", "view"],
      defaultValue: "",
    }),
  },
  args: { label: "Application", open: "" },
  render: (args) => html`
    <wk-menubar label=${args.label} open=${args.open} .menus=${menus}></wk-menubar>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
