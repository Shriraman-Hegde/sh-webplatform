import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import { WEBKIT_SELECT_PLACEMENTS } from "../../src/components/form/wk-select/wk-select.js";
import "../../src/components/form/wk-multi-select/index.js";
import { attr, componentDocs, disabledArg, sizeArg } from "../_helpers.js";

const options = [
  { value: "a", label: "Ada", icon: "user" },
  { value: "g", label: "Grace" },
  { value: "l", label: "Lin", icon: "home" },
];

const meta: Meta = {
  title: "Form/Multi-select",
  component: "wk-multi-select",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Chosen labels appear as chips in option order. The list stays open. value is those ids. A named control posts one entry per id.",
  ),
  argTypes: {
    label: attr("Field label.", { defaultValue: "" }),
    value: attr("Chosen ids. A comma-separated attribute is split into that list.", { defaultValue: "" }),
    size: sizeArg,
    placement: attr("Side the menu opens toward.", {
      control: "select",
      options: [...WEBKIT_SELECT_PLACEMENTS],
      defaultValue: "bottom",
      type: WEBKIT_SELECT_PLACEMENTS.map((placement) => `"${placement}"`).join(" | "),
    }),
    hoist: attr("Paint the menu on the top layer.", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    disabled: disabledArg,
  },
  args: {
    label: "People",
    value: "a,l",
    size: "md",
    placement: "bottom",
    hoist: true,
    disabled: false,
  },
  render: (args) => html`
    <div style="max-width:28rem;padding:6rem 2rem">
      <wk-multi-select
        label=${args.label}
        .value=${args.value}
        size=${args.size}
        placement=${args.placement}
        ?hoist=${args.hoist}
        ?disabled=${args.disabled}
        .options=${options}
      ></wk-multi-select>
    </div>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
