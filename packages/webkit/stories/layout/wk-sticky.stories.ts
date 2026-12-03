import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-sticky/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Sticky",
  component: "wk-sticky",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Sticky bar. part=bar. offset is the top offset.",
  ),
  args: { offset: "0px" },
  argTypes: {
    offset: attr("CSS top offset. Default 0px"),
  },
  render: (args) => html`
    <div style="height: 8rem; overflow: auto">
      <wk-sticky offset=${args.offset}>Section</wk-sticky>
      <div style="height: 16rem; padding: 1rem 0">Body</div>
    </div>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
