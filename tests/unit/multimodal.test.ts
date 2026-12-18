import { describe, expect, it } from "vitest";
import {
  validateAttachment,
  guessMimeType,
  kindFromMimeType,
  parseDocument,
  describeImage,
  buildAttachmentContext,
} from "@genpilot/multimodal";

describe("multimodal", () => {
  it("validates allowed file types and sizes", () => {
    expect(validateAttachment({ fileName: "doc.pdf", sizeBytes: 100 })).toEqual({ ok: true });
    expect(validateAttachment({ fileName: "bad.exe", sizeBytes: 100 }).ok).toBe(false);
    expect(validateAttachment({ fileName: "empty.txt", sizeBytes: 0 }).ok).toBe(false);
  });

  it("guesses mime types from extensions", () => {
    expect(guessMimeType("readme.md")).toBe("text/markdown");
    expect(kindFromMimeType("image/png")).toBe("image");
  });

  it("parses plain text documents", async () => {
    const buffer = new TextEncoder().encode("Hola mundo");
    const parsed = await parseDocument({ buffer, mimeType: "text/plain", fileName: "a.txt" });
    expect(parsed.text).toBe("Hola mundo");
    expect(parsed.chunks.length).toBeGreaterThan(0);
  });

  it("parses json documents", async () => {
    const buffer = new TextEncoder().encode('{"a":1}');
    const parsed = await parseDocument({
      buffer,
      mimeType: "application/json",
      fileName: "a.json",
    });
    expect(parsed.text).toContain('"a": 1');
  });

  it("describes image dimensions", () => {
    const buffer = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0,
      2, 0, 0, 0, 3,
    ]);
    const description = describeImage({ buffer, mimeType: "image/png", fileName: "x.png" });
    expect(description.width).toBe(2);
    expect(description.height).toBe(3);
  });

  it("builds attachment context", () => {
    const context = buildAttachmentContext([
      { id: "1", fileName: "a.txt", kind: "document", extractedText: "texto" },
    ]);
    expect(context[0]?.name).toBe("a.txt");
    expect(context[0]?.text).toBe("texto");
  });
});
