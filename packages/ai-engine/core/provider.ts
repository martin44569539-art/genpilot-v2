import type {
  AiCompletion,
  AiCompletionRequest,
  AiModel,
  AiProviderConfig,
  AiProviderId,
  AiProviderStatus,
  AiStreamEvent,
} from "./types";
import type { AiResult } from "./result";

export interface AiProvider {
  readonly id: AiProviderId;
  readonly name: string;
  readonly config: AiProviderConfig;
  isConfigured(): boolean;
  status(): AiProviderStatus;
  defaultModel(): string;
  listModels(): readonly AiModel[];
  complete(request: AiCompletionRequest): Promise<AiResult<AiCompletion>>;
  /** Optional streaming path. Uses standard web streams and SSE. */
  stream?(request: AiCompletionRequest): AsyncIterable<AiStreamEvent>;
  testConnection(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
}
