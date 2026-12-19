import type { McpConnection, McpToolCall, McpToolSchema } from "./types";

export interface McpTransport {
  connect(endpoint: string): Promise<void>;
  disconnect(): Promise<void>;
  listTools(): Promise<McpToolSchema[]>;
  callTool(name: string, args: Record<string, unknown>): Promise<unknown>;
}

export class InMemoryMcpTransport implements McpTransport {
  private connected = false;
  private readonly tools: McpToolSchema[];

  constructor(tools: McpToolSchema[] = []) {
    this.tools = tools;
  }

  async connect(_endpoint: string): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  async listTools(): Promise<McpToolSchema[]> {
    if (!this.connected) throw new Error("Not connected");
    return this.tools;
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    if (!this.connected) throw new Error("Not connected");
    const tool = this.tools.find((item) => item.name === name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    return { ok: true, tool: name, arguments: args };
  }
}

export class McpManager {
  private readonly connections = new Map<string, McpConnection>();
  private readonly transports = new Map<string, McpTransport>();
  private readonly calls: McpToolCall[] = [];

  register(connection: McpConnection, transport: McpTransport): void {
    this.connections.set(connection.id, connection);
    this.transports.set(connection.id, transport);
  }

  async connect(connectionId: string): Promise<boolean> {
    const connection = this.connections.get(connectionId);
    const transport = this.transports.get(connectionId);
    if (!connection || !transport) return false;
    try {
      await transport.connect(connection.endpoint);
      connection.status = "connected";
      return true;
    } catch {
      connection.status = "error";
      return false;
    }
  }

  async disconnect(connectionId: string): Promise<boolean> {
    const connection = this.connections.get(connectionId);
    const transport = this.transports.get(connectionId);
    if (!connection || !transport) return false;
    await transport.disconnect();
    connection.status = "disconnected";
    return true;
  }

  async discoverTools(connectionId: string): Promise<McpToolSchema[]> {
    const transport = this.transports.get(connectionId);
    if (!transport) return [];
    try {
      return await transport.listTools();
    } catch {
      return [];
    }
  }

  validateArgs(schema: McpToolSchema, args: Record<string, unknown>): boolean {
    if (!schema.inputSchema || typeof schema.inputSchema !== "object") return true;
    const required = (schema.inputSchema as { required?: string[] }).required ?? [];
    return required.every((key) => Object.prototype.hasOwnProperty.call(args, key));
  }

  async executeTool(
    connectionId: string,
    tool: string,
    args: Record<string, unknown>,
    allowedTools: string[],
  ): Promise<McpToolCall> {
    const connection = this.connections.get(connectionId);
    const transport = this.transports.get(connectionId);
    const at = new Date().toISOString();
    if (!connection || !transport || connection.status !== "connected") {
      const call: McpToolCall = {
        connectionId,
        tool,
        arguments: args,
        result: null,
        ok: false,
        error: "Connection not available",
        at,
      };
      this.calls.push(call);
      return call;
    }
    if (!allowedTools.includes(tool)) {
      const call: McpToolCall = {
        connectionId,
        tool,
        arguments: args,
        result: null,
        ok: false,
        error: "Tool not allowed",
        at,
      };
      this.calls.push(call);
      return call;
    }
    const tools = await this.discoverTools(connectionId);
    const schema = tools.find((item) => item.name === tool);
    if (schema && !this.validateArgs(schema, args)) {
      const call: McpToolCall = {
        connectionId,
        tool,
        arguments: args,
        result: null,
        ok: false,
        error: "Invalid arguments",
        at,
      };
      this.calls.push(call);
      return call;
    }
    try {
      const result = await transport.callTool(tool, args);
      const call: McpToolCall = {
        connectionId,
        tool,
        arguments: args,
        result,
        ok: true,
        error: null,
        at,
      };
      this.calls.push(call);
      return call;
    } catch (error) {
      const call: McpToolCall = {
        connectionId,
        tool,
        arguments: args,
        result: null,
        ok: false,
        error: error instanceof Error ? error.message : "Unknown error",
        at,
      };
      this.calls.push(call);
      return call;
    }
  }

  revoke(connectionId: string): boolean {
    const connection = this.connections.get(connectionId);
    if (!connection) return false;
    this.connections.delete(connectionId);
    this.transports.delete(connectionId);
    return true;
  }

  listConnections(applicationId: string): McpConnection[] {
    return [...this.connections.values()].filter((c) => c.applicationId === applicationId);
  }

  auditLog(): McpToolCall[] {
    return [...this.calls];
  }
}
