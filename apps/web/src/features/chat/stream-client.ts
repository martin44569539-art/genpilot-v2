export type SseHandler = (event: string, data: unknown) => void;

/**
 * Reads a Server-Sent Events response body with the standard ReadableStream
 * reader. Works in modern browsers and keeps no vendor-specific dependency.
 */
export async function readSse(response: Response, onEvent: SseHandler): Promise<void> {
  const body = response.body;
  if (!body) return;
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flushFrame = (frame: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of frame.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    try {
      onEvent(event, JSON.parse(dataLines.join("\n")));
    } catch {
      // A malformed frame is ignored; the stream continues.
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index = buffer.indexOf("\n\n");
      while (index >= 0) {
        const frame = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        flushFrame(frame);
        index = buffer.indexOf("\n\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.trim().length > 0) flushFrame(buffer);
  } finally {
    reader.releaseLock();
  }
}
