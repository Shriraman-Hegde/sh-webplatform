import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-number-field/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Form/Number Field",
  component: "wk-number-field",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Number field with step buttons. Values snap to step and clamp to min and max. hint and message match the text field.",
  ),
  args: {
    label: "Quantity",
    name: "",
    value: "2",
    min: "0",
    max: "10",
    step: "1",
    size: "md",
    hint: "",
    message: "",
    disabled: false,
    error: false,
  },
  argTypes: {
    label: attr("Field label"),
    name: attr("Form name"),
    value: attr("Current number"),
    min: attr("Minimum"),
    max: attr("Maximum"),
    step: attr("Step amount. Typed values snap to it"),
    size: attr("sm | md | lg", { control: "select", options: ["sm", "md", "lg"], defaultValue: "md" }),
    hint: attr("Helper text"),
    message: attr("Error or status text"),
    disabled: attr("Disables the field", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    error: attr("Error state", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
  },
  render: (args) => html`
    <wk-number-field
      label=${args.label}
      name=${args.name}
      value=${args.value}
      min=${args.min}
      max=${args.max}
      step=${args.step}
      size=${args.size}
      hint=${args.hint}
      message=${args.message}
      ?disabled=${args.disabled}
      ?error=${args.error}
    ></wk-number-field>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
