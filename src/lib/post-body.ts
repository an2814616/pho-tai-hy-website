export type PostBlock =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "paragraph"; text: string };

/** Dòng "1. Tiêu đề" dài hơn mức này là câu văn, không phải đề mục. */
const MAX_NUMBERED_HEADING = 110;

const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Đọc nội dung bài (ô văn bản thuần trong CMS) thành khối: đề mục, danh sách gạch đầu dòng, đoạn văn.
 * - "# …" / "## …" → H2, "### …" trở xuống → H3 (H1 là tiêu đề bài).
 * - "1. Tiêu đề" đứng riêng → H2; nhiều dòng đánh số liền nhau là các bước → giữ nguyên là đoạn văn.
 * - Cả dòng "**Chữ đậm**" (không phải câu văn) → H3; "**…**" giữa câu → chữ đậm (boldParts).
 * - Đề mục đầu tiên trùng tiêu đề bài (dán cả bài vào ô nội dung) → bỏ, không lặp H1.
 */
export function parsePostBody(body: string, title: string): PostBlock[] {
  const lines = body.split(/\r?\n/).map((line) => line.trim());
  const blocks: PostBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
    paragraph = [];
  };
  const numbered = (line: string | undefined) => /^\d{1,2}[.)]\s+\S/.test(line ?? "");

  lines.forEach((line, index) => {
    const marked = /^(#{1,6})\s+(.+)$/.exec(line);
    const bold = /^\*\*([^*]+)\*\*$/.exec(line);
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    const isNumberedHeading =
      numbered(line) &&
      line.length <= MAX_NUMBERED_HEADING &&
      !/[.;,]$/.test(line) &&
      !numbered(lines[index - 1]) &&
      !numbered(lines[index + 1]);
    if (line === "") flush();
    else if (marked) {
      flush();
      blocks.push({ kind: "heading", level: marked[1].length <= 2 ? 2 : 3, text: marked[2].trim() });
    } else if (bold && bold[1].length <= MAX_NUMBERED_HEADING && !/[.;,]$/.test(bold[1]) && paragraph.length === 0) {
      blocks.push({ kind: "heading", level: 3, text: bold[1].replace(/:$/, "").trim() });
    } else if (bullet) {
      flush();
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(bullet[1]);
      else blocks.push({ kind: "list", items: [bullet[1]] });
    } else if (isNumberedHeading) {
      flush();
      blocks.push({ kind: "heading", level: 2, text: line });
    } else paragraph.push(line);
  });
  flush();

  const [first] = blocks;
  return first?.kind === "heading" && normalize(first.text) === normalize(title) ? blocks.slice(1) : blocks;
}

/** Tách "a **b** c" thành các khúc thường / đậm. */
export function boldParts(text: string): { text: string; bold: boolean }[] {
  return text
    .split(/\*\*([^*]+)\*\*/)
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

/** Chữ một dòng cho thẻ mô tả: gộp khoảng trắng, cắt ở ranh giới từ. */
export function metaText(text: string, max = 160): string {
  const line = text.replace(/^#{1,6}\s+/gm, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).replace(/[,;:.–-]+$/, "")}…`;
}
