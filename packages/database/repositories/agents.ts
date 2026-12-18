import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readBoolean,
  readJsonObject,
  readNullableString,
  readNumber,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type {
  Agent,
  AgentRole,
  AgentStatus,
  AgentTool,
  JsonObject,
  ToolApprovalMode,
} from "../types/entities";

function toAgent(row: Row): Agent {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    name: readString(row, "name"),
    description: readString(row, "description"),
    role: readString(row, "role") as AgentRole,
    instructions: readString(row, "instructions"),
    objective: readString(row, "objective"),
    personality: readJsonObject(row, "personality"),
    provider: readNullableString(row, "provider"),
    model: readNullableString(row, "model"),
    status: readString(row, "status") as AgentStatus,
    isPrimary: readBoolean(row, "is_primary"),
    version: readNumber(row, "version"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

function toAgentTool(row: Row): AgentTool {
  return {
    id: readString(row, "id"),
    agentId: readString(row, "agent_id"),
    toolKey: readString(row, "tool_key"),
    config: readJsonObject(row, "config"),
    approvalMode: readString(row, "approval_mode") as ToolApprovalMode,
    enabled: readBoolean(row, "enabled"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateAgentInput = {
  applicationId: string;
  name: string;
  description?: string;
  role?: AgentRole;
  instructions?: string;
  objective?: string;
  personality?: Agent["personality"];
  provider?: string | null;
  model?: string | null;
  isPrimary?: boolean;
  createdBy: string;
};

export async function createAgent(
  client: DatabaseClient,
  input: CreateAgentInput,
): Promise<DatabaseResult<Agent>> {
  const result = await client.insert("agents", {
    application_id: input.applicationId,
    name: input.name,
    description: input.description ?? "",
    role: input.role ?? "assistant",
    instructions: input.instructions ?? "",
    objective: input.objective ?? "",
    personality: input.personality ?? {},
    provider: input.provider ?? null,
    model: input.model ?? null,
    is_primary: input.isPrimary ?? false,
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toAgent(result.data) };
}

export async function getAgent(
  client: DatabaseClient,
  agentId: string,
): Promise<DatabaseResult<Agent | null>> {
  return selectOne(client, "agents", agentId, toAgent);
}

export async function listAgents(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<Agent[]>> {
  return selectMany(
    client,
    "agents",
    {
      match: { application_id: applicationId },
      orderBy: { column: "created_at", ascending: false },
    },
    toAgent,
  );
}

export async function listPrimaryAgent(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<Agent | null>> {
  const result = await client.select("agents", {
    match: { application_id: applicationId, is_primary: true },
  });
  if (!result.ok) return result;
  const first = result.data[0];
  return { ok: true, data: first ? toAgent(first) : null };
}

export async function updateAgent(
  client: DatabaseClient,
  agentId: string,
  patch: {
    name?: string;
    description?: string;
    role?: AgentRole;
    instructions?: string;
    objective?: string;
    personality?: Agent["personality"];
    provider?: string | null;
    model?: string | null;
    status?: AgentStatus;
    isPrimary?: boolean;
    version?: number;
  },
): Promise<DatabaseResult<Agent>> {
  const values = compact({
    name: patch.name,
    description: patch.description,
    role: patch.role,
    instructions: patch.instructions,
    objective: patch.objective,
    personality: patch.personality,
    provider: patch.provider,
    model: patch.model,
    status: patch.status,
    is_primary: patch.isPrimary,
    version: patch.version,
  });
  return updateRow(client, "agents", { id: agentId }, values, toAgent);
}

export async function deleteAgent(
  client: DatabaseClient,
  agentId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "agents", { id: agentId });
}

export type CreateAgentToolInput = {
  agentId: string;
  toolKey: string;
  config?: JsonObject;
  approvalMode?: ToolApprovalMode;
  enabled?: boolean;
};

export async function createAgentTool(
  client: DatabaseClient,
  input: CreateAgentToolInput,
): Promise<DatabaseResult<AgentTool>> {
  const result = await client.insert("agent_tools", {
    agent_id: input.agentId,
    tool_key: input.toolKey,
    config: input.config ?? {},
    approval_mode: input.approvalMode ?? "manual",
    enabled: input.enabled ?? true,
  });
  if (!result.ok) return result;
  return { ok: true, data: toAgentTool(result.data) };
}

export async function listAgentTools(
  client: DatabaseClient,
  agentId: string,
): Promise<DatabaseResult<AgentTool[]>> {
  return selectMany(
    client,
    "agent_tools",
    { match: { agent_id: agentId }, orderBy: { column: "created_at", ascending: false } },
    toAgentTool,
  );
}

export async function updateAgentTool(
  client: DatabaseClient,
  toolId: string,
  patch: { config?: JsonObject; approvalMode?: ToolApprovalMode; enabled?: boolean },
): Promise<DatabaseResult<AgentTool>> {
  const values = compact({
    config: patch.config,
    approval_mode: patch.approvalMode,
    enabled: patch.enabled,
  });
  return updateRow(client, "agent_tools", { id: toolId }, values, toAgentTool);
}

export async function deleteAgentTool(
  client: DatabaseClient,
  toolId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "agent_tools", { id: toolId });
}
