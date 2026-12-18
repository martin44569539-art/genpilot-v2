import type { TranscriptionResult } from "./types";

export type AudioInput = {
  buffer: Uint8Array;
  mimeType: string;
  fileName: string;
  language?: string;
};

export function toTranscriptionPlaceholder(input: AudioInput): TranscriptionResult {
  return {
    text: "",
    language: input.language ?? null,
    durationSeconds: null,
    metadata: {
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
      status: "pending-provider",
    },
  };
}

export type { TranscriptionResult };
