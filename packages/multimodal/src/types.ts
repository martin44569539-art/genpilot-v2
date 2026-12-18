export type AttachmentKind = "document" | "image" | "audio" | "video" | "other";

export type ProcessingStatus = "pending" | "processing" | "ready" | "failed";

export type AttachmentMetadata = Readonly<Record<string, unknown>>;

export type Attachment = {
  id: string;
  workspaceId: string;
  conversationId: string | null;
  projectId: string | null;
  applicationId: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  kind: AttachmentKind;
  status: ProcessingStatus;
  extractedText: string | null;
  metadata: AttachmentMetadata;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type ParsedDocument = {
  text: string;
  metadata: AttachmentMetadata;
  chunks: readonly string[];
};

export type ImageDescription = {
  width: number | null;
  height: number | null;
  format: string;
  base64: string | null;
  metadata: AttachmentMetadata;
};

export type TranscriptionResult = {
  text: string;
  language: string | null;
  durationSeconds: number | null;
  metadata: AttachmentMetadata;
};

export type ValidationResult = { ok: true } | { ok: false; reason: string };

export type MultimodalError = {
  code: string;
  message: string;
  retryable: boolean;
};
