import type { ContentIdea, Platform } from "../../shared/types";

function cell(value: string | number) {
  const text = String(value);
  // A leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(ideas: ContentIdea[]) {
  const header = ["Format", "Post time", "AI virality estimate", "Hook", "Caption", "Call to action"];
  const rows = ideas.map((i) => [i.format, i.postTime, i.viralityScore, i.hook, i.caption, i.cta]);
  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

export function downloadIdeas(ideas: ContentIdea[], platform: Platform) {
  // The byte order mark lets Excel read Hindi text and emojis correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(ideas)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `brandspark-${platform}-ideas.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
