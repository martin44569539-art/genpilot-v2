# Runtime

`packages/runtime` provides the build, execution and agent runtime used by GenPilot.

## Parts

- `BuildRunner` — job queue with retries, cancellation and status updates.
- `AppRuntime` — isolated application runs through a `ProcessManager`.
- `AgentRuntime` — agent configuration, knowledge retrieval and tool checks.
- `McpManager` — MCP connections, discovery, validation and execution.
- `VisitorSessionManager` — per-visitor sessions with expiry.
- `LimitsManager` — request, token and concurrency limits.
- `SecretStore` — server-side encrypted secrets.

## Security

Secrets never leave the server. MCP connections are scoped to an application and
an explicit allow-list of agents and tools.
