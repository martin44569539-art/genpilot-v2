/** Domain types of the stored records. Timestamps are ISO 8601 strings in UTC. */

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

export type JsonObject = { [key: string]: JsonValue };

export type AppRole = "operator" | "member";

export type WorkspaceRole = "owner" | "editor" | "viewer";

export type ProjectStatus = "active" | "archived";

export type ApplicationStatus = "draft" | "building" | "ready" | "failed" | "archived";

export type AgentStatus = "draft" | "active" | "disabled" | "archived";

export type AgentRole =
  "assistant" | "sales" | "support" | "technical" | "informative" | "specialist" | "internal";

export type ToolApprovalMode = "auto" | "manual";

export type ConfigurationEnvironment = "development" | "preview" | "production";

export type LibraryItemKind = "component" | "template" | "prompt" | "asset" | "snippet";

export type LibraryItemStatus = "draft" | "published" | "archived";

export type MessageRole = "user" | "assistant" | "system" | "tool";

export type ConversationStatus = "active" | "archived";

export type MessageStatus = "pending" | "streaming" | "completed" | "error" | "cancelled";

export type BuildRequestStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export type ArtifactKind = "file" | "archive" | "diff" | "screenshot" | "log";

export type JobKind = "build" | "preview" | "deploy" | "cleanup";

export type JobStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export type DeploymentEnvironment = "preview" | "production";

export type DeploymentStatus = "pending" | "building" | "live" | "failed" | "rolled_back";

export type Profile = {
  id: string;
  email: string;
  displayName: string;
  role: AppRole;
  createdAt: string;
  updatedAt: string;
};

export type Operator = {
  userId: string;
  email: string;
  active: boolean;
  grantedAt: string;
  revokedAt: string | null;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMember = {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
};

export type Project = {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Application = {
  id: string;
  projectId: string;
  name: string;
  slug: string;
  framework: string;
  status: ApplicationStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Configuration = {
  id: string;
  applicationId: string;
  environment: ConfigurationEnvironment;
  key: string;
  value: JsonValue;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type LibraryItem = {
  id: string;
  workspaceId: string;
  kind: LibraryItemKind;
  name: string;
  slug: string;
  description: string;
  content: JsonObject;
  status: LibraryItemStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Conversation = {
  id: string;
  workspaceId: string;
  projectId: string | null;
  applicationId: string | null;
  title: string;
  status: ConversationStatus;
  archivedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  requestId: string | null;
  errorCode: string | null;
  editedAt: string | null;
  metadata: JsonObject;
  createdBy: string | null;
  createdAt: string;
};

export type BuildRequest = {
  id: string;
  projectId: string;
  applicationId: string | null;
  conversationId: string | null;
  prompt: string;
  status: BuildRequestStatus;
  requestedBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Artifact = {
  id: string;
  applicationId: string;
  buildRequestId: string | null;
  kind: ArtifactKind;
  name: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string | null;
  createdBy: string | null;
  createdAt: string;
};

export type ExecutionJob = {
  id: string;
  applicationId: string;
  buildRequestId: string | null;
  kind: JobKind;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  scheduledAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorCode: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Deployment = {
  id: string;
  applicationId: string;
  artifactId: string | null;
  environment: DeploymentEnvironment;
  status: DeploymentStatus;
  version: string;
  url: string | null;
  deployedBy: string | null;
  startedAt: string;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Agent = {
  id: string;
  applicationId: string;
  name: string;
  description: string;
  role: AgentRole;
  instructions: string;
  objective: string;
  personality: JsonObject;
  provider: string | null;
  model: string | null;
  status: AgentStatus;
  isPrimary: boolean;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type AgentTool = {
  id: string;
  agentId: string;
  toolKey: string;
  config: JsonObject;
  approvalMode: ToolApprovalMode;
  enabled: boolean;
  createdAt: string;
};

export type AuditEvent = {
  id: string;
  workspaceId: string | null;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: JsonObject;
  createdAt: string;
};

export type ApplicationVersion = {
  id: string;
  applicationId: string;
  versionNumber: number;
  label: string;
  changeNote: string;
  snapshot: JsonObject;
  isPublished: boolean;
  publishedAt: string | null;
  createdBy: string;
  createdAt: string;
};

export type ArtifactVersion = {
  id: string;
  artifactId: string;
  versionNumber: number;
  storagePath: string;
  sizeBytes: number;
  checksum: string | null;
  changeNote: string;
  createdBy: string | null;
  createdAt: string;
};

export type KnowledgeSourceKind = "document" | "product" | "faq" | "instruction" | "link";

export type KnowledgeSourceStatus = "pending" | "processed" | "failed";

export type KnowledgeSource = {
  id: string;
  agentId: string;
  kind: KnowledgeSourceKind;
  title: string;
  content: JsonObject;
  status: KnowledgeSourceStatus;
  errorMessage: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type KnowledgeChunk = {
  id: string;
  sourceId: string;
  chunkIndex: number;
  content: string;
  metadata: JsonObject;
  createdAt: string;
};
