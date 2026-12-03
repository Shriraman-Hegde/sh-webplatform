import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-stack/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Stack",
  component: "wk-stack",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Slot layout with a gap. align and justify are optional. part=stack.",
  ),
  args: { orientation: "horizontal", gap: "md", align: "", justify: "" },
  argTypes: {
    orientation: attr("vertical | horizontal", { control: "select", options: ["vertical", "horizontal"] }),
    gap: attr("sm | md | lg", { control: "select", options: ["sm", "md", "lg"] }),
    align: attr("start | center | end | stretch", { control: "select", options: ["", "start", "center", "end", "stretch"] }),
    justify: attr("start | center | end | between", { control: "select", options: ["", "start", "center", "end", "between"] }),
  },
  render: (args) => html`
    <wk-stack orientation=${args.orientation} gap=${args.gap} align=${args.align} justify=${args.justify}>
      <span>One</span>
      <span>Two</span>
    </wk-stack>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
