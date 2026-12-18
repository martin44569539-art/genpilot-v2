# AI engine

Phase 8 adds one infrastructure for every AI provider. The package is
`@genpilot/ai-engine`; only `apps/web` imports it.

## Package

| Folder            | Responsibility                                                                |
| ----------------- | ----------------------------------------------------------------------------- |
| `core/`           | Shared types, errors, results, provider interface, credentials, usage logging |
| `providers/`      | OpenRouter, Groq, Gemini and Mistral implementations                          |
| `registry/`       | Registration and lookup of providers                                          |
| `model-catalog/`  | Static model catalogs and lookup helpers                                      |
| `model-selector/` | Manual and function-based model selection                                     |
| `preferences/`    | Stored model preferences per function                                         |
| `prompts/`        | Prompt templates and rendering                                                |
| `orchestration/`  | Task execution, usage recording and result shaping                            |

## Providers

Supported providers: `openrouter`, `groq`, `gemini`, `mistral`. A provider
without an API key reports `unconfigured` and does not attempt a request.

## Security

API keys are read from server-side environment variables only. They are never
logged or included in error messages.

## Usage

Callers use `AiProvider.complete()` or `runAiTask()`. Both return
`AiResult`. Timeouts, output limits and provider errors are part of that
result, not thrown.

Phase 9 adds `AiProvider.stream()`. It reads Server-Sent Events with the
standard `ReadableStream` API and yields `AiStreamEvent` values: `delta`, `done`
and `error`. Streaming works without a hosting-specific API.
