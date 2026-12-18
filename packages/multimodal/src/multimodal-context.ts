export type MultimodalContextAttachmentKind = "document" | "image" | "audio";

export type MultimodalContextAttachment = {
  kind: MultimodalContextAttachmentKind;
  name: string;
  mimeType?: string;
  text?: string;
};

export type AttachmentLike = {
  id: string;
  fileName: string;
  kind: string;
  extractedText: string | null;
  metadata?: Readonly<Record<string, unknown>>;
};

export function toContextAttachment(attachment: AttachmentLike): MultimodalContextAttachment {
  const kind: MultimodalContextAttachmentKind =
    attachment.kind === "image" ? "image" : attachment.kind === "audio" ? "audio" : "document";
  return {
    kind,
    name: attachment.fileName,
    mimeType:
      typeof attachment.metadata?.mimeType === "string" ? attachment.metadata.mimeType : undefined,
    text: attachment.extractedText ?? undefined,
  };
}

export function buildAttachmentContext(
  attachments: readonly AttachmentLike[],
): MultimodalContextAttachment[] {
  return attachments.map(toContextAttachment);
}
