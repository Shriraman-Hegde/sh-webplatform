import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-button/index.js";
import "../../src/components/layout/wk-segmented/index.js";
import "../../src/components/layout/wk-top-bar/index.js";
import { attr, componentDocs } from "../_helpers.js";

const views = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
];

const meta: Meta = {
  title: "Layout/Top Bar",
  component: "wk-top-bar",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Page bar. title, an optional subtitle, and an optional icon. Slots: start, default, end. The default slot is centered. sticky pins the bar and lifts it.",
  ),
  args: {
    title: "Records",
    subtitle: "Open items",
    icon: "folder",
    sticky: true,
  },
  argTypes: {
    title: attr("Bar title. Blank hides the heading", { defaultValue: "Records" }),
    subtitle: attr("Optional line under the title. Blank hides it", { defaultValue: "Open items" }),
    icon: attr("Optional icon beside the title. Blank hides it", { defaultValue: "folder" }),
    sticky: attr("Pins the bar to the top of its scroller", {
      control: "boolean",
      defaultValue: "true",
      type: "boolean",
    }),
  },
  render: (args) => html`
    <section style="height: 20rem; overflow: auto; background: color-mix(in srgb, var(--wk-ink) 4%, var(--wk-surface));">
      <wk-top-bar
        title=${args.title}
        subtitle=${args.subtitle}
        icon=${args.icon}
        ?sticky=${args.sticky}
      >
        <wk-button slot="start" variant="ghost">Menu</wk-button>
        <wk-segmented label="View" value="list" .options=${views}></wk-segmented>
        <wk-button slot="end" variant="ghost">Account</wk-button>
        <wk-button slot="end" variant="primary">New</wk-button>
      </wk-top-bar>
      <div style="height: 32rem; padding: var(--wk-space-6);">12 records are open.</div>
    </section>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
