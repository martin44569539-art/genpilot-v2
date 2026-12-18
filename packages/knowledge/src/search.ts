export type SearchableChunk = {
  id: string;
  content: string;
  metadata?: Record<string, unknown>;
};

export type SearchResult = {
  id: string;
  content: string;
  score: number;
  metadata?: Record<string, unknown>;
};

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü\s]/gi, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

export function scoreChunk(chunk: SearchableChunk, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;
  const chunkTokens = tokenize(chunk.content);
  const chunkSet = new Set(chunkTokens);
  let matches = 0;
  for (const token of queryTokens) {
    if (chunkSet.has(token)) matches += 1;
  }
  return matches / queryTokens.length;
}

export function searchChunks(chunks: SearchableChunk[], query: string, limit = 10): SearchResult[] {
  const queryTokens = tokenize(query);
  const scored = chunks
    .map((chunk) => ({
      id: chunk.id,
      content: chunk.content,
      score: scoreChunk(chunk, queryTokens),
      metadata: chunk.metadata,
    }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
