import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-time-field/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Form/Time Field",
  component: "wk-time-field",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Time field. value is HH:MM. The clock icon sits inside the field and opens the browser time picker. icon-position is start or end.",
  ),
  args: {
    label: "Start",
    name: "",
    value: "09:00",
    min: "",
    max: "",
    step: "",
    "icon-position": "end",
    size: "md",
    hint: "",
    message: "",
    disabled: false,
    error: false,
  },
  argTypes: {
    label: attr("Field label"),
    name: attr("Form name"),
    value: attr("HH:MM"),
    min: attr("Earliest time, HH:MM"),
    max: attr("Latest time, HH:MM"),
    step: attr("Step in seconds"),
    "icon-position": attr("start | end. Default end", {
      control: "select",
      options: ["start", "end"],
      defaultValue: "end",
    }),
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
    <wk-time-field
      label=${args.label}
      name=${args.name}
      value=${args.value}
      min=${args.min}
      max=${args.max}
      step=${args.step}
      icon-position=${args["icon-position"]}
      size=${args.size}
      hint=${args.hint}
      message=${args.message}
      ?disabled=${args.disabled}
      ?error=${args.error}
    ></wk-time-field>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
export const IconAtStart: Story = { args: { "icon-position": "start" } };
