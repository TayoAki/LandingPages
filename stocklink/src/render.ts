export const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Assistant replies as safe HTML: paragraphs, "- " lists, **bold**, and https links only. */
export function renderReply(text: string) {
  const inline = (line: string) =>
    esc(line)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  // Group consecutive lines: runs of "- " lines become a list, everything else a paragraph.
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      blocks.push({ list: false, lines: [] });
      continue;
    }
    const list = /^\s*[-*•]\s+/.test(line);
    const last = blocks.at(-1);
    if (last && last.list === list && last.lines.length) last.lines.push(line);
    else blocks.push({ list, lines: [line] });
  }
  return blocks
    .filter((block) => block.lines.length)
    .map((block) =>
      block.list
        ? `<ul>${block.lines.map((l) => `<li>${inline(l.replace(/^\s*[-*•]\s+/, ""))}</li>`).join("")}</ul>`
        : `<p>${block.lines.map((l) => inline(l.replace(/^#+\s*/, ""))).join("<br>")}</p>`,
    )
    .join("");
}
