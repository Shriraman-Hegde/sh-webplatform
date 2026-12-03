import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/form/wk-file-drop/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Form/File Drop",
  component: "wk-file-drop",
  tags: ["autodocs"],
  parameters: componentDocs(
    "File picker. Browse works on its own. Set drop to also accept dragged files. icon names an optional glyph. accept filters the files.",
  ),
  args: {
    label: "Attachments",
    name: "files",
    accept: "image/*",
    icon: "upload",
    multiple: true,
    drop: true,
    hint: "",
    message: "",
    disabled: false,
    error: false,
  },
  argTypes: {
    label: attr("Field label"),
    name: attr("Form name"),
    icon: attr("Optional icon name. Blank hides the glyph"),
    drop: attr("Accept dragged files. Off until set", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    accept: attr("Accepted file types, such as image/* or .pdf"),
    multiple: attr("Allow several files", {
      control: "boolean",
      defaultValue: "false",
      type: "boolean",
    }),
    value: attr("Property: File[]. A named control posts these files.", { control: false }),
    files: attr("Property: { name, size, type }[] for the current value", { control: false }),
    hint: attr("Helper text"),
    message: attr("Error or status text"),
    disabled: attr("Disables the drop zone", {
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
    <wk-file-drop
      label=${args.label}
      name=${args.name}
      accept=${args.accept}
      icon=${args.icon}
      ?multiple=${args.multiple}
      ?drop=${args.drop}
      hint=${args.hint}
      message=${args.message}
      ?disabled=${args.disabled}
      ?error=${args.error}
    ></wk-file-drop>
  `,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
export const BrowseOnly: Story = { args: { icon: "", drop: false } };
