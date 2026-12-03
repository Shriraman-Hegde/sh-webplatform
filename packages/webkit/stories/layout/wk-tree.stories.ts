import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-tree/index.js";
import { attr, componentDocs } from "../_helpers.js";

const meta: Meta = {
  title: "Layout/Tree",
  component: "wk-tree",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Nested tree. Arrow keys move. ArrowRight opens a branch. A leaf click selects it. nodes is { id, label, icon?, children? }[].",
  ),
  argTypes: {
    nodes: attr("Property: { id, label, icon?, children? }[]", { control: false }),
    expanded: attr("Property: string[]", { control: false }),
    selected: attr("Selected leaf id"),
  },
  render: () => html`<wk-tree label="Folders" .expanded=${["files"]} .nodes=${[{ id: "files", label: "Files", icon: "folder", children: [{ id: "brief", label: "Brief", icon: "file" }] }, { id: "notes", label: "Notes" }]}></wk-tree>`,
};

export default meta;
type Story = StoryObj;

export const Overview: Story = {};
