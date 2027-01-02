import { strToU8, zipSync } from "fflate";
import { PDFDocument, type PDFFont, StandardFonts, rgb } from "pdf-lib";
import type { Doc } from "./table.ts";

const x = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const run = (t: string, bold = false) => `<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
const para = (t: string, style = "") => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ""}${run(t)}</w:p>`;

/** A Word file with real headings and tables, so staff can go on editing it. */
export function docx(d: Doc): Uint8Array<ArrayBuffer> {
  const table = (rows: string[][], head?: string[]) => {
    const n = Math.max(...rows.map((r) => r.length), head?.length ?? 0), first = n === 3 ? 4560 : 7200, rest = Math.floor((9360 - first) / (n - 1));
    const tr = (r: string[], top: boolean) => `<w:tr>${top ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${r.map((c, i) => `<w:tc><w:tcPr><w:tcW w:w="${i ? rest : first}" w:type="dxa"/></w:tcPr><w:p>${i ? '<w:pPr><w:jc w:val="right"/></w:pPr>' : ""}${run(c, top)}</w:p></w:tc>`).join("")}</w:tr>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${["top", "bottom", "insideH"].map((b) => `<w:${b} w:val="single" w:sz="6" w:space="0" w:color="B9C5E6"/>`).join("")}</w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${first}"/>${`<w:gridCol w:w="${rest}"/>`.repeat(n - 1)}</w:tblGrid>${head ? tr(head, true) : ""}${rows.map((r) => tr(r, false)).join("")}</w:tbl><w:p/>`;
  };
  const body = [para(d.title, "Title"), para(`${d.organization} for ${d.funder}`), para(d.period), ...d.parts.map((p) => para(p.title, "Heading1") + (p.rows ? table(p.rows, p.head) + (p.note ? para(p.note) : "") : (p.text || "").split(/\n+/).map((t) => para(t)).join(""))), para(d.foot)].join("");
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', top = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const style = (id: string, name: string, size: number, before: number) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="100"/>${id === "Heading1" ? '<w:outlineLvl w:val="0"/>' : ""}</w:pPr><w:rPr><w:b/><w:color w:val="14205A"/><w:sz w:val="${size}"/></w:rPr></w:style>`;
  return zipSync({
    "[Content_Types].xml": strToU8(`${top}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`),
    "_rels/.rels": strToU8(`${top}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
    "word/_rels/document.xml.rels": strToU8(`${top}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    "word/styles.xml": strToU8(`${top}<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${style("Title", "Title", 40, 0)}${style("Heading1", "heading 1", 26, 280)}</w:styles>`),
    "word/document.xml": strToU8(`${top}<w:document ${ns}><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`),
  });
}

export async function pdf(d: Doc): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create(), plain = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold), known = new Set(plain.getCharacterSet());
  doc.setTitle(d.title); doc.setLanguage("en-US"); doc.setProducer("FunderPack"); doc.setCreator("FunderPack");
  const W = 612, H = 792, M = 64, ink = rgb(0.08, 0.13, 0.35), text = rgb(0.11, 0.13, 0.25), rule = rgb(0.73, 0.77, 0.9);
  // This font covers Western European letters. Others lose their accent, and the Word file keeps them.
  const safe = (s: string) => [...s.replace(/\t/g, " ")].map((c) => (known.has(c.codePointAt(0)!) ? c : (c.normalize("NFD")[0] ?? "")) ).map((c) => (known.has(c.codePointAt(0)!) ? c : "?")).join("");
  let page = doc.addPage([W, H]), y = H - M;
  const room = (h: number) => { if (y - h < M) { page = doc.addPage([W, H]); y = H - M; } };
  const wrap = (s: string, f: PDFFont, size: number, w: number) => { const out: string[] = []; let line = ""; for (const word of safe(s).split(/\s+/)) { const next = line ? `${line} ${word}` : word; if (line && f.widthOfTextAtSize(next, size) > w) { out.push(line); line = word; } else line = next; } return [...out, line]; };
  const write = (s: string, f = plain, size = 11, gap = 4, color = text) => { for (const p of s.split(/\n+/)) for (const l of wrap(p, f, size, W - 2 * M)) { room(size + gap); y -= size + gap; page.drawText(l, { x: M, y, size, font: f, color }); } };
  write(d.title, bold, 21, 5, ink); y -= 6; write(`${d.organization} for ${d.funder}`); write(d.period);
  for (const p of d.parts) {
    room(70); y -= 18; write(p.title, bold, 13, 4, ink); y -= 5;
    if (!p.rows) { write(p.text || ""); continue; }
    const n = Math.max(...p.rows.map((r) => r.length)), full = W - 2 * M, right = (i: number) => (n === 2 ? W - M : M + full * [0, 0.72, 1][i]!);
    for (const [k, r] of [...(p.head ? [p.head] : []), ...p.rows].entries()) {
      const f = p.head && k === 0 ? bold : plain, size = f === bold ? 9.5 : 10.5, lines = wrap(r[0]!, f, 10.5, n === 2 ? full * 0.75 : full * 0.46), cells = r.slice(1).map((c) => wrap(c, f, size, full * (n === 2 ? 0.22 : 0.24))), deep = Math.max(lines.length, ...cells.map((c) => c.length));
      room(deep * 13 + 9); page.drawLine({ start: { x: M, y: y - 2 }, end: { x: W - M, y: y - 2 }, thickness: 0.7, color: rule });
      cells.forEach((c, i) => c.forEach((t, j) => page.drawText(t, { x: right(i + 1) - f.widthOfTextAtSize(t, size), y: y - 15 - j * 13, size, font: f, color: text })));
      lines.forEach((l, j) => page.drawText(l, { x: M, y: y - 15 - j * 13, size: 10.5, font: f, color: text })); y -= deep * 13;
      y -= 7;
    }
    if (p.note) { y -= 2; write(p.note, plain, 9, 3); }
  }
  y -= 14; write(d.foot, plain, 9, 3);
  return new Uint8Array(await doc.save());
}

const cell = (s: string) => { const t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
export const csv = (d: Doc) => `\ufeff${[["Section", "Line", "Value", "Second value"], ["Report", d.title, d.period], ...d.parts.flatMap((p) => (p.rows ? [...(p.head ? [[p.title, ...p.head]] : []), ...p.rows.map((r) => [p.title, ...r]), ...(p.note ? [[p.title, p.note]] : [])] : [[p.title, p.text ?? ""]]))].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
