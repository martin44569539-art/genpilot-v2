import { describe, expect, it } from "vitest";
import {
  AppRuntime,
  InMemoryProcessManager,
  McpManager,
  InMemoryMcpTransport,
  VisitorSessionManager,
  LimitsManager,
  SecretStore,
} from "@genpilot/runtime";

describe("runtime app", () => {
  it("starts and stops a run", async () => {
    const runtime = new AppRuntime(new InMemoryProcessManager(), {
      maxMemoryMb: 128,
      maxCpuMs: 1000,
      timeoutMs: 1000,
      maxConcurrency: 1,
    });
    const run = await runtime.start("app-1");
    expect(run.state).toBe("running");
    const stopped = await runtime.stop(run.id);
    expect(stopped).toBe(true);
    expect(runtime.get(run.id)?.state).toBe("stopped");
  });
});

describe("runtime mcp", () => {
  it("executes an allowed tool", async () => {
    const manager = new McpManager();
    const transport = new InMemoryMcpTransport([
      { name: "echo", description: "echo", inputSchema: { required: ["value"] } },
    ]);
    manager.register(
      {
        id: "conn-1",
        applicationId: "app-1",
        name: "srv",
        endpoint: "x",
        allowedAgents: [],
        allowedTools: ["echo"],
        status: "disconnected",
      },
      transport,
    );
    await manager.connect("conn-1");
    const call = await manager.executeTool("conn-1", "echo", { value: "hi" }, ["echo"]);
    expect(call.ok).toBe(true);
    expect(manager.auditLog()).toHaveLength(1);
  });

  it("rejects disallowed tool", async () => {
    const manager = new McpManager();
    const transport = new InMemoryMcpTransport([]);
    manager.register(
      {
        id: "conn-2",
        applicationId: "app-1",
        name: "srv",
        endpoint: "x",
        allowedAgents: [],
        allowedTools: [],
        status: "disconnected",
      },
      transport,
    );
    await manager.connect("conn-2");
    const call = await manager.executeTool("conn-2", "echo", {}, []);
    expect(call.ok).toBe(false);
  });
});

describe("runtime sessions", () => {
  it("creates and expires sessions", () => {
    const manager = new VisitorSessionManager();
    const session = manager.create("app-1", "visitor-1", 1000);
    expect(manager.isExpired(session, new Date(Date.now() + 2000))).toBe(true);
    manager.increment(session.id, 5);
    expect(manager.get(session.id)?.tokenCount).toBe(5);
  });
});

describe("runtime limits", () => {
  it("enforces request limits", () => {
    const manager = new LimitsManager({
      maxRequests: 1,
      maxTokens: 10,
      maxConcurrency: 1,
      windowMs: 1000,
    });
    expect(manager.check("app", "agent").allowed).toBe(true);
    manager.start("app", "agent");
    manager.finish("app", "agent", 1);
    expect(manager.check("app", "agent").allowed).toBe(false);
  });
});

describe("runtime secrets", () => {
  it("stores and reads encrypted values", () => {
    const store = new SecretStore("master-key");
    store.set("app-1", "token", "secret-value");
    expect(store.get("app-1", "token")).toBe("secret-value");
    expect(store.list("app-1")).toContain("token");
    expect(store.delete("app-1", "token")).toBe(true);
    expect(store.get("app-1", "token")).toBeNull();
  });
});
