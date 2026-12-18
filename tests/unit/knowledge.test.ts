import { describe, expect, it } from "vitest";
import { chunkByParagraphs, chunkText, nextVersionNumber, searchChunks } from "@genpilot/knowledge";

describe("knowledge chunking", () => {
  it("returns the whole text when short", () => {
    expect(chunkText("hello world")).toEqual(["hello world"]);
  });

  it("splits long text into chunks", () => {
    const text = "a".repeat(1200);
    const chunks = chunkText(text, { chunkSize: 500, overlap: 50 });
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(500);
  });

  it("chunks by paragraphs", () => {
    const text = "Para one.\n\nPara two.\n\nPara three.";
    const chunks = chunkByParagraphs(text, 20);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
  });
});

describe("knowledge search", () => {
  it("ranks chunks by query overlap", () => {
    const results = searchChunks(
      [
        { id: "1", content: "GenPilot builds apps" },
        { id: "2", content: "Weather is nice" },
      ],
      "GenPilot apps",
    );
    expect(results[0]?.id).toBe("1");
  });
});

describe("knowledge versioning", () => {
  it("computes next version number", () => {
    expect(nextVersionNumber([])).toBe(1);
    expect(nextVersionNumber([1, 3, 2])).toBe(4);
  });
});
