import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-skip-link/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Skip Link",
  component: "wk-skip-link",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Link fixed to the top of the viewport. It stays hidden until it receives focus.",
  ),
  args: { href: "#main", label: "Skip to content" },
  argTypes: {
    href: attr("Skip target. Default #main"),
    label: attr("Link text"),
  },
  render: (args) => html`
    <div>
      <wk-skip-link href=${args.href} label=${args.label}></wk-skip-link>
      <main id="main">Content</main>
    </div>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
