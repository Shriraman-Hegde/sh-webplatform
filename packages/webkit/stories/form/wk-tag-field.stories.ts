import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-tag-field/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Form/Tag Field",
  component: "wk-tag-field",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Tags added with Enter or a comma. Backspace on an empty draft removes the last tag. A named control posts one entry per tag.",
  ),
  args: {
    label: "Labels",
    name: "",
    value: "Draft, Platform",
    hint: "",
    message: "",
    disabled: false,
    error: false,
  },
  argTypes: {
    label: attr("Field label"),
    name: attr("Form name"),
    value: attr("Comma-separated tags. tags is the same list."),
    tags: attr("Same list as value.", { control: false }),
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
    <wk-tag-field
      label=${args.label}
      name=${args.name}
      value=${args.value}
      hint=${args.hint}
      message=${args.message}
      ?disabled=${args.disabled}
      ?error=${args.error}
    ></wk-tag-field>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
