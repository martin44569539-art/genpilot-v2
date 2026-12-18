import type { ImageDescription } from "./types";

function byte(buffer: Uint8Array, index: number): number {
  const value = buffer[index];
  return typeof value === "number" ? value : 0;
}

function readDimensions(
  buffer: Uint8Array,
  mimeType: string,
): { width: number | null; height: number | null } {
  if (mimeType === "image/png" && buffer.length >= 24) {
    const width =
      (byte(buffer, 16) << 24) |
      (byte(buffer, 17) << 16) |
      (byte(buffer, 18) << 8) |
      byte(buffer, 19);
    const height =
      (byte(buffer, 20) << 24) |
      (byte(buffer, 21) << 16) |
      (byte(buffer, 22) << 8) |
      byte(buffer, 23);
    return { width, height };
  }
  if (mimeType === "image/jpeg") {
    let i = 2;
    while (i < buffer.length - 9) {
      if (byte(buffer, i) !== 0xff) {
        i += 1;
        continue;
      }
      const marker = byte(buffer, i + 1);
      if (marker === 0xc0 || marker === 0xc2) {
        const height = (byte(buffer, i + 5) << 8) | byte(buffer, i + 6);
        const width = (byte(buffer, i + 7) << 8) | byte(buffer, i + 8);
        return { width, height };
      }
      const len = (byte(buffer, i + 2) << 8) | byte(buffer, i + 3);
      i += 2 + len;
    }
  }
  return { width: null, height: null };
}

export function describeImage(input: {
  buffer: Uint8Array;
  mimeType: string;
  fileName: string;
}): ImageDescription {
  const { width, height } = readDimensions(input.buffer, input.mimeType);
  const base64 = Buffer.from(input.buffer).toString("base64");
  return {
    width,
    height,
    format: input.mimeType,
    base64,
    metadata: {
      fileName: input.fileName,
      sizeBytes: input.buffer.length,
    },
  };
}

export function toDataUrl(mimeType: string, buffer: Uint8Array): string {
  return `data:${mimeType};base64,${Buffer.from(buffer).toString("base64")}`;
}
