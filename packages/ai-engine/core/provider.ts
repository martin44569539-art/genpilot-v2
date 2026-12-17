import type {
  AiCompletion,
  AiCompletionRequest,
  AiModel,
  AiProviderConfig,
  AiProviderId,
  AiProviderStatus,
} from "./types.js";
import type { AiResult } from "./result.js";

export interface AiProvider {
  readonly id: AiProviderId;
  readonly name: string;
  readonly config: AiProviderConfig;
  isConfigured(): boolean;
  status(): AiProviderStatus;
  defaultModel(): string;
  listModels(): readonly AiModel[];
  complete(request: AiCompletionRequest): Promise<AiResult<AiCompletion>>;
  testConnection(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
}
