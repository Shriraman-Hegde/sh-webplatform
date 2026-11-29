import type { WkGridColumn, WkGridRow } from "./wk-data-grid.js";

function cell(row: WkGridRow, key: string): string {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

function csvCell(value: string): string {
  const text = /^[=+\-@\t]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function tableCsv(columns: WkGridColumn[], rows: WkGridRow[]): string {
  const lines = [
    columns.map((column) => csvCell(column.label)).join(","),
    ...rows.map((row) => columns.map((column) => csvCell(cell(row, column.key))).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

function pdfText(value: string): string {
  const encoded = [...value].map((char) => {
    if (char === "\\") return "\\\\";
    if (char === "(") return "\\(";
    if (char === ")") return "\\)";
    const code = char.codePointAt(0) ?? 63;
    if (code < 32 || code > 255) return "?";
    if (code > 126) return `\\${code.toString(8).padStart(3, "0")}`;
    return char;
  }).join("");
  return `(${encoded})`;
}

function clip(value: string, width: number, size: number): string {
  const max = Math.max(4, Math.floor(width / (size * 0.52)) - 1);
  return value.length > max ? `${value.slice(0, max - 1)}...` : value;
}

export function tablePdf(title: string, columns: WkGridColumn[], rows: WkGridRow[]): Uint8Array<ArrayBuffer> {
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 40;
  const rowHeight = 18;
  const fontSize = 9;
  const usable = pageWidth - margin * 2;
  const colWidth = usable / Math.max(columns.length, 1);
  const titleBlock = title ? 28 : 0;
  const rowsPerPage = Math.max(1, Math.floor((pageHeight - margin * 2 - titleBlock) / rowHeight) - 1);
  const chunks: WkGridRow[][] = [];
  if (rows.length === 0) chunks.push([]);
  else for (let index = 0; index < rows.length; index += rowsPerPage) chunks.push(rows.slice(index, index + rowsPerPage));

  const streams = chunks.map((chunk, pageIndex) => {
    const lines: string[] = ["0.86 0.89 0.92 RG", "0.6 w", "0 0 0 rg"];
    let top = pageHeight - margin;
    if (pageIndex === 0 && title) {
      lines.push("BT", "/F2 14 Tf", `${margin} ${top - 14} Td`, `${pdfText(title)} Tj`, "ET");
      top -= titleBlock;
    }
    const draw = (values: string[], bold: boolean, y: number) => {
      lines.push(`${margin} ${y} m ${margin + usable} ${y} l S`);
      lines.push(`${margin} ${y - rowHeight} m ${margin + usable} ${y - rowHeight} l S`);
      values.forEach((value, index) => {
        const x = margin + index * colWidth + 4;
        lines.push("BT", `/${bold ? "F2" : "F1"} ${fontSize} Tf`, `${x} ${y - 13} Td`, `${pdfText(clip(value, colWidth, fontSize))} Tj`, "ET");
      });
    };
    draw(columns.map((column) => column.label), true, top);
    top -= rowHeight;
    for (const row of chunk) {
      draw(columns.map((column) => cell(row, column.key)), false, top);
      top -= rowHeight;
    }
    return lines.join("\n");
  });

  const kids = streams.map((_, index) => `${5 + index * 2} 0 R`).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${streams.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  streams.forEach((stream, index) => {
    const content = 6 + index * 2;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${content} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`,
    );
    objects.push(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`);
  });

  let body = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(new TextEncoder().encode(body).length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = new TextEncoder().encode(body).length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index += 1) {
    body += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const encoded = new TextEncoder().encode(body);
  const bytes = new Uint8Array(encoded.byteLength);
  bytes.set(encoded);
  return bytes;
}

export function saveFile(name: string, data: Blob): void {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
