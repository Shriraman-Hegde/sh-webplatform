import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-button/index.js";
import "../../src/components/layout/wk-drawer/index.js";
import { attr, componentDocs } from "../_helpers.js";

function openDrawer(id: string) {
  const drawer = document.getElementById(id) as (HTMLElement & { open: boolean }) | null;
  if (drawer) drawer.open = true;
}

function closeHost(event: Event) {
  const host = (event.currentTarget as HTMLElement).closest("wk-drawer") as HTMLElement & { open: boolean };
  host.open = false;
}

const meta: Meta = {
  title: "Layout/Drawer",
  component: "wk-drawer",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Side panel. size is sm, md, or lg. Closes on the backdrop, Escape, or the close button. Actions go in the actions slot.",
  ),
  argTypes: {
    open: attr("Show the panel.", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    heading: attr("Panel heading.", { defaultValue: "Record" }),
    placement: attr("Which side the panel sits on.", {
      control: "select",
      options: ["end", "start"],
      defaultValue: "end",
      type: '"end" | "start"',
    }),
    size: attr("sm | md | lg. Default md.", {
      control: "select",
      options: ["sm", "md", "lg"],
      defaultValue: "md",
      type: '"sm" | "md" | "lg"',
    }),
  },
  args: { open: false, heading: "Record", placement: "end", size: "md" },
  render: (args) => html`
    <wk-button variant="primary" @click=${() => openDrawer("record-drawer")}>Open record</wk-button>
    <wk-drawer
      id="record-drawer"
      ?open=${args.open}
      heading=${args.heading}
      placement=${args.placement}
      size=${args.size}
      @wk-close=${(event: Event) => {
        (event.currentTarget as HTMLElement & { open: boolean }).open = false;
      }}
    >
      <p style="margin:0">Filed by Ada Lovelace. The request is ready for review.</p>
      <wk-button slot="actions" variant="secondary" @click=${closeHost}>Cancel</wk-button>
      <wk-button slot="actions" variant="primary" @click=${closeHost}>Save</wk-button>
    </wk-drawer>
  `,
};

export default meta;
type Story = StoryObj;
export const Overview: Story = {};
