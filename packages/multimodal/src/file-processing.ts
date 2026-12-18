import { createHash } from "node:crypto";

export function sha256(buffer: Uint8Array): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export function toUint8Array(buffer: ArrayBuffer | Uint8Array): Uint8Array {
  return buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
}

export async function readBlobAsBuffer(blob: Blob): Promise<Uint8Array> {
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

export function decodeText(buffer: Uint8Array, encoding = "utf-8"): string {
  const decoder = new TextDecoder(encoding);
  return decoder.decode(buffer);
}

export function safeFileName(fileName: string): string {
  return fileName.replace(/[/\\]/g, "_").replace(/\s+/g, " ").trim().slice(0, 200);
}
