export type AiErrorCode =
  | "unconfigured"
  | "invalid_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "rate_limited"
  | "timeout"
  | "aborted"
  | "network"
  | "provider_error"
  | "parse_error"
  | "output_limit"
  | "unknown";

export type AiError = {
  code: AiErrorCode;
  message: string;
  provider?: string;
  status?: number;
  retryable: boolean;
  details?: unknown;
};

export function aiError(
  code: AiErrorCode,
  message: string,
  options: {
    provider?: string;
    status?: number;
    retryable?: boolean;
    details?: unknown;
  } = {},
): AiError {
  return {
    code,
    message,
    provider: options.provider,
    status: options.status,
    retryable: options.retryable ?? false,
    details: options.details,
  };
}
