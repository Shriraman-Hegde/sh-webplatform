import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-code/index.js";
import { attr, componentDocs } from "../_helpers.js";

const sample = `const open = true;
wk.dispatch("ready", { open });`;

const meta: Meta = {
  title: "Layout/Code",
  component: "wk-code",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Inline or block code. label names a block. copy adds a button that copies the text. wrap lets a block break long lines.",
  ),
  args: {
    label: "open.ts",
    block: true,
    copy: true,
    wrap: false,
  },
  argTypes: {
    label: attr("Optional name shown above a block"),
    block: attr("Renders a preformatted block", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    copy: attr("Shows a button that copies the code. Off until set", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    wrap: attr("Wraps long lines in a block", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
  },
  render: (args) => html`
    <wk-code
      label=${args.label}
      ?block=${args.block}
      ?copy=${args.copy}
      ?wrap=${args.wrap}
    >${sample}</wk-code>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
export const Inline: Story = {
  args: { block: false, copy: false, label: "" },
  render: () => html`<p>Use <wk-code>wk-button</wk-code> for the action.</p>`,
};
