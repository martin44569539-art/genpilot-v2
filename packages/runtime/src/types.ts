export type JobState = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export type RuntimeJob = {
  id: string;
  applicationId: string;
  kind: string;
  state: JobState;
  attempts: number;
  maxAttempts: number;
  errorCode: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type ResourceLimits = {
  maxMemoryMb: number;
  maxCpuMs: number;
  timeoutMs: number;
  maxConcurrency: number;
};

export type BuildResultSummary = {
  ok: boolean;
  files: number;
  errors: string[];
};

export type LogLevel = "info" | "warn" | "error";

export type LogEntry = {
  level: LogLevel;
  message: string;
  at: string;
};

export type AppRunState = "idle" | "starting" | "running" | "stopped" | "crashed";

export type AppRun = {
  id: string;
  applicationId: string;
  state: AppRunState;
  startedAt: string | null;
  stoppedAt: string | null;
  logs: LogEntry[];
  pid: number | null;
};

export type AgentConfig = {
  applicationId: string;
  agentId: string;
  model: string;
  instructions: string;
  allowedTools: string[];
  allowedMcpConnections: string[];
  knowledgeAgentId: string;
};

export type AgentSession = {
  id: string;
  visitorId: string;
  applicationId: string;
  context: Record<string, unknown>;
  messages: string[];
  createdAt: string;
  expiresAt: string;
};

export type McpConnection = {
  id: string;
  applicationId: string;
  name: string;
  endpoint: string;
  allowedAgents: string[];
  allowedTools: string[];
  status: "connected" | "disconnected" | "error";
};

export type McpToolSchema = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
};

export type McpToolCall = {
  connectionId: string;
  tool: string;
  arguments: Record<string, unknown>;
  result: unknown;
  ok: boolean;
  error: string | null;
  at: string;
};

export type VisitorSession = {
  id: string;
  applicationId: string;
  visitorId: string;
  createdAt: string;
  expiresAt: string;
  requestCount: number;
  tokenCount: number;
};

export type UsageLimits = {
  maxRequests: number;
  maxTokens: number;
  maxConcurrency: number;
  windowMs: number;
};

export type SecretRecord = {
  id: string;
  applicationId: string;
  name: string;
  encryptedValue: string;
  createdAt: string;
};
