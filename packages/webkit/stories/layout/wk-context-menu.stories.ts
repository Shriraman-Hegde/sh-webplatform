import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-context-menu/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Context Menu",
  component: "wk-context-menu",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Right-click menu for the default slot. Arrow keys move. items is { value, label, icon?, disabled? }[]. part=menu.",
  ),
  args: { label: "Context menu" },
  argTypes: {
    label: attr("Accessible name"),
    items: attr("Property: { value, label, icon?, disabled? }[]", { control: false }),
  },
  render: (args) => html`
    <wk-context-menu label=${args.label} .items=${[{ value: "edit", label: "Edit", icon: "file" }, { value: "remove", label: "Remove", disabled: true }]}>
      <p>Right-click this text</p>
    </wk-context-menu>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
