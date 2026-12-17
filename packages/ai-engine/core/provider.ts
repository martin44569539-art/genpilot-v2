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
  chat(request: AiCompletionRequest): Promise<AiResult<AiCompletion>>;
  generate(request: AiCompletionRequest): Promise<AiResult<AiCompletion>>;
  run(request: AiCompletionRequest): Promise<AiResult<AiCompletion>>;
  testConnection(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
  test(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
  healthCheck(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
  ping(): Promise<AiResult<{ ok: true; latencyMs: number }>>;
}
