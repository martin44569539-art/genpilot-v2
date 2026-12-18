import { readProviderApiKey } from "@genpilot/ai-engine";

const GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const GROQ_TRANSCRIPTION_MODEL = "whisper-large-v3";
const GEMINI_CHAT_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GEMINI_VISION_MODEL = "gemini-2.0-flash";

function toBase64(buffer: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < buffer.length; index += chunkSize) {
    const chunk = buffer.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function transcribeAudio(
  buffer: Uint8Array,
  mimeType: string,
  fileName: string,
): Promise<string | null> {
  const apiKey = readProviderApiKey("groq");
  if (!apiKey) return null;

  try {
    const formData = new FormData();
    const blob = new Blob([buffer as unknown as BlobPart], { type: mimeType || "audio/webm" });
    formData.append("file", blob, fileName || "audio.webm");
    formData.append("model", GROQ_TRANSCRIPTION_MODEL);
    formData.append("response_format", "json");

    const response = await fetch(GROQ_TRANSCRIPTION_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { text?: unknown };
    return typeof data.text === "string" && data.text.trim().length > 0 ? data.text.trim() : null;
  } catch {
    return null;
  }
}

export async function describeImageWithAi(
  buffer: Uint8Array,
  mimeType: string,
  fileName: string,
): Promise<string | null> {
  const apiKey = readProviderApiKey("gemini");
  if (!apiKey) return null;

  try {
    const base64 = toBase64(buffer);
    const dataUrl = `data:${mimeType || "image/png"};base64,${base64}`;
    const response = await fetch(GEMINI_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GEMINI_VISION_MODEL,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Describe la imagen "${fileName}" de forma concisa y útil para un asistente de chat. Incluye texto visible si lo hay.`,
              },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
        max_tokens: 300,
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim().length > 0 ? content.trim() : null;
  } catch {
    return null;
  }
}
