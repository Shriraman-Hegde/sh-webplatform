/** Glyphs the installed icon package does not ship yet. Shared names resolve from that package. */
export const appIconNames = [
  "calendar",
  "chevrons-left",
  "chevrons-right",
  "filter",
  "download",
  "upload",
  "copy",
  "eye",
  "eye-off",
  "mail",
  "bell",
  "file",
  "folder",
  "lock",
  "refresh",
  "clock",
  "phone",
] as const;

export type AppIconName = (typeof appIconNames)[number];
