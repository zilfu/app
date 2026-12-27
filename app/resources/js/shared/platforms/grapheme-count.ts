const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });

/** Count characters as people see them, as Bluesky does. An emoji counts as one. */
export function graphemeCount(value: string): number {
  return [...graphemes.segment(value)].length;
}
