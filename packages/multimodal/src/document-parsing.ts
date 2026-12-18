import type { ParsedDocument } from "./types";

const CHUNK_SIZE = 1200;

function chunkText(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < normalized.length) {
    const end = Math.min(cursor + CHUNK_SIZE, normalized.length);
    chunks.push(normalized.slice(cursor, end));
    cursor = end;
  }
  return chunks;
}

function plainTextResult(text: string, metadata: Record<string, unknown>): ParsedDocument {
  return { text, metadata, chunks: chunkText(text) };
}

async function parsePdf(buffer: Uint8Array): Promise<ParsedDocument> {
  try {
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(Buffer.from(buffer));
    const text = typeof data.text === "string" ? data.text : "";
    return plainTextResult(text, { pages: data.numpages ?? null });
  } catch (error) {
    throw new Error(`No se pudo leer el PDF: ${errorMessage(error)}`);
  }
}

async function parseDocx(buffer: Uint8Array): Promise<ParsedDocument> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
    return plainTextResult(result.value ?? "", { messages: result.messages?.length ?? 0 });
  } catch (error) {
    throw new Error(`No se pudo leer el DOCX: ${errorMessage(error)}`);
  }
}

async function parseXlsx(buffer: Uint8Array): Promise<ParsedDocument> {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheets: string[] = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const csv = XLSX.utils.sheet_to_csv(sheet);
      sheets.push(`## ${sheetName}\n${csv}`);
    }
    const text = sheets.join("\n\n");
    return plainTextResult(text, { sheets: workbook.SheetNames });
  } catch (error) {
    throw new Error(`No se pudo leer el XLSX: ${errorMessage(error)}`);
  }
}

function parseCsv(text: string): ParsedDocument {
  return plainTextResult(text, { format: "csv" });
}

function parseJson(text: string): ParsedDocument {
  try {
    const parsed = JSON.parse(text);
    const pretty = JSON.stringify(parsed, null, 2);
    return plainTextResult(pretty, { format: "json", valid: true });
  } catch {
    return plainTextResult(text, { format: "json", valid: false });
  }
}

function parseMarkdown(text: string): ParsedDocument {
  return plainTextResult(text, { format: "markdown" });
}

function parsePlainText(text: string): ParsedDocument {
  return plainTextResult(text, { format: "text" });
}

export async function parseDocument(input: {
  buffer: Uint8Array;
  mimeType: string;
  fileName: string;
}): Promise<ParsedDocument> {
  const mimeType = input.mimeType.toLowerCase();
  if (mimeType === "application/pdf") return parsePdf(input.buffer);
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return parseDocx(input.buffer);
  }
  if (mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    return parseXlsx(input.buffer);
  }
  if (mimeType === "text/csv") {
    return parseCsv(decodeBuffer(input.buffer));
  }
  if (mimeType === "application/json") {
    return parseJson(decodeBuffer(input.buffer));
  }
  if (mimeType === "text/markdown") {
    return parseMarkdown(decodeBuffer(input.buffer));
  }
  if (mimeType === "text/plain") {
    return parsePlainText(decodeBuffer(input.buffer));
  }
  // Fallback: try as text.
  const text = decodeBuffer(input.buffer);
  return plainTextResult(text, { format: "unknown", mimeType });
}

function decodeBuffer(buffer: Uint8Array): string {
  const decoder = new TextDecoder("utf-8");
  return decoder.decode(buffer);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
