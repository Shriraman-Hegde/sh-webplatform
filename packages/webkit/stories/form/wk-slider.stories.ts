import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-slider/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Form/Slider",
  component: "wk-slider",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Range slider. Emits wk-input while dragging and wk-change when the value settles.",
  ),
  args: {
    label: "Volume",
    name: "",
    value: "40",
    min: "0",
    max: "100",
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
    value: attr("Current value"),
    min: attr("Minimum"),
    max: attr("Maximum"),
    step: attr("Step amount"),
    size: attr("sm | md | lg", { control: "select", options: ["sm", "md", "lg"], defaultValue: "md" }),
    hint: attr("Helper text"),
    message: attr("Error or status text"),
    disabled: attr("Disables the slider", {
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
    <wk-slider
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
    ></wk-slider>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
