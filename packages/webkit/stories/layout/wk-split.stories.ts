import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-split/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Split",
  component: "wk-split",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Two panes. Slots primary and secondary. orientation is horizontal or vertical. position is a percent from 20 to 80. Arrow keys move the divider.",
  ),
  argTypes: {
    orientation: attr("horizontal | vertical. Horizontal places the panes side by side", {
      control: "select",
      options: ["horizontal", "vertical"],
      defaultValue: "horizontal",
    }),
    position: attr("Divider percent"),
  },
  args: { orientation: "horizontal", position: 40 },
  render: (args) => html`
    <wk-split orientation=${args.orientation} position=${args.position}>
      <div slot="primary">List</div>
      <div slot="secondary">Detail</div>
    </wk-split>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
