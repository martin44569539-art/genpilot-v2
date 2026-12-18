import { NextResponse } from "next/server";
import { openChatApi } from "@/lib/chat";
import { uploadAttachmentFile } from "@/lib/supabase/storage-gateway";
import { transcribeAudio, describeImageWithAi } from "@/lib/multimodal/analysis";
import {
  validateAttachment,
  guessMimeType,
  kindFromMimeType,
  parseDocument,
  describeImage,
  sha256,
} from "@genpilot/multimodal";

export const dynamic = "force-dynamic";

const MAX_SIZE = 25 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Solicitud no válida." } },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Falta el archivo." } },
      { status: 400 },
    );
  }

  const mimeType = guessMimeType(file.name, file.type);
  const validation = validateAttachment({ fileName: file.name, mimeType, sizeBytes: file.size });
  if (!validation.ok) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: validation.reason } },
      { status: 400 },
    );
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Archivo demasiado grande." } },
      { status: 413 },
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const kind = kindFromMimeType(mimeType);

  let extractedText = "";
  let metadata: Record<string, unknown> = { sha256: sha256(buffer), sizeBytes: file.size };

  try {
    if (kind === "image") {
      const description = describeImage({ buffer, mimeType, fileName: file.name });
      metadata = { ...metadata, width: description.width, height: description.height };
      const aiDescription = await describeImageWithAi(buffer, mimeType, file.name);
      extractedText = `Imagen: ${file.name} (${description.width ?? "?"}x${description.height ?? "?"}).`;
      if (aiDescription) {
        extractedText += ` ${aiDescription}`;
        metadata = { ...metadata, aiDescription };
      }
    } else if (kind === "document") {
      const parsed = await parseDocument({ buffer, mimeType, fileName: file.name });
      extractedText = parsed.text;
      metadata = { ...metadata, ...parsed.metadata, chunks: parsed.chunks.length };
    } else if (kind === "audio") {
      const transcription = await transcribeAudio(buffer, mimeType, file.name);
      if (transcription) {
        extractedText = transcription;
        metadata = { ...metadata, transcription, transcribed: true };
      } else {
        extractedText = `[Audio: ${file.name}]`;
        metadata = { ...metadata, transcribed: false };
      }
    }
  } catch (error) {
    return NextResponse.json(
      {
        error: {
          code: "parse_error",
          message: error instanceof Error ? error.message : "No se pudo procesar el archivo.",
        },
      },
      { status: 422 },
    );
  }

  const id =
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `att-${Date.now()}`;

  const upload = await uploadAttachmentFile(access.access.supabase, {
    workspaceId: access.access.workspace.id,
    attachmentId: id,
    fileName: file.name,
    contentType: mimeType,
    bytes: buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer,
  });
  if (!upload.ok) {
    return NextResponse.json(
      { error: { code: upload.error.code, message: "No se pudo guardar el archivo." } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    data: {
      id,
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      kind,
      extractedText,
      metadata,
      storagePath: upload.data.path,
    },
  });
}
