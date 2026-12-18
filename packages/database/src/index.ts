export {
  DATABASE_DOMAINS,
  TABLE_DOMAINS,
  TABLE_NAMES,
  type DatabaseDomain,
  type TableName,
} from "../schema/tables";

export {
  RELATIONS,
  type Relation,
  type RelationAction,
  type RelationTarget,
} from "../schema/relations";

export {
  POLICY_MATRIX,
  STORAGE_POLICIES,
  type PolicyRule,
  type TablePolicies,
} from "../policies/policy-matrix";

export { MIGRATION_DIRECTORY, MIGRATIONS, SEED_FILE, type Migration } from "../migrations/manifest";

export {
  LIBRARY_MIME_TYPES,
  STORAGE_BUCKETS,
  STORAGE_LIMITS,
  artifactStoragePath,
  attachmentStoragePath,
  buildStoragePath,
  isWorkspaceStoragePath,
  libraryStoragePath,
  type StorageBucket,
} from "../storage/storage";

export type {
  AppRole,
  Agent,
  AgentRole,
  AgentStatus,
  AgentTool,
  Application,
  ApplicationStatus,
  Artifact,
  ArtifactKind,
  AuditEvent,
  BuildRequest,
  BuildRequestStatus,
  Configuration,
  ConfigurationEnvironment,
  Conversation,
  ConversationStatus,
  Deployment,
  DeploymentEnvironment,
  DeploymentStatus,
  ExecutionJob,
  JobKind,
  JobStatus,
  JsonObject,
  JsonPrimitive,
  JsonValue,
  LibraryItem,
  LibraryItemKind,
  LibraryItemStatus,
  Message,
  MessageRole,
  MessageStatus,
  ToolApprovalMode,
  Operator,
  Profile,
  Project,
  ProjectStatus,
  Workspace,
  WorkspaceMember,
  WorkspaceRole,
} from "../types/entities";

export {
  databaseFailure,
  mapDatabaseErrorCode,
  type DatabaseError,
  type DatabaseErrorCode,
  type DatabaseOk,
  type DatabaseResult,
} from "../repositories/errors";

export type {
  DatabaseClient,
  Filter,
  FilterValue,
  OrderBy,
  Row,
  SelectOptions,
  UpsertOptions,
} from "../repositories/client";

export { getProfile, listOperators, updateProfile, upsertOperator } from "../repositories/identity";

export {
  addWorkspaceMember,
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  removeWorkspaceMember,
  updateWorkspace,
  updateWorkspaceMemberRole,
  type CreateWorkspaceInput,
} from "../repositories/workspaces";

export {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
  type CreateProjectInput,
} from "../repositories/projects";

export {
  createAgent,
  createAgentTool,
  deleteAgent,
  deleteAgentTool,
  getAgent,
  listAgentTools,
  listAgents,
  listPrimaryAgent,
  updateAgent,
  updateAgentTool,
  type CreateAgentInput,
  type CreateAgentToolInput,
} from "../repositories/agents";

export {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
  type CreateApplicationInput,
} from "../repositories/applications";

export {
  deleteConfiguration,
  listConfigurations,
  setConfiguration,
  updateConfigurationValue,
  type SetConfigurationInput,
} from "../repositories/configurations";

export {
  createLibraryItem,
  deleteLibraryItem,
  getLibraryItem,
  listLibraryItems,
  updateLibraryItem,
  type CreateLibraryItemInput,
} from "../repositories/library";

export {
  appendMessage,
  createConversation,
  deleteConversation,
  deleteMessage,
  findMessageByRequestId,
  getConversation,
  getMessage,
  listConversations,
  listMessages,
  renameConversation,
  updateConversation,
  updateMessage,
  type AppendMessageInput,
  type CreateConversationInput,
  type ListConversationsOptions,
  type UpdateConversationInput,
  type UpdateMessageInput,
} from "../repositories/conversations";

export {
  createBuildRequest,
  deleteBuildRequest,
  getBuildRequest,
  listBuildRequests,
  updateBuildRequestStatus,
  type CreateBuildRequestInput,
} from "../repositories/build-requests";

export {
  createArtifact,
  deleteArtifact,
  getArtifact,
  listArtifacts,
  type CreateArtifactInput,
} from "../repositories/artifacts";

export {
  createExecutionJob,
  deleteExecutionJob,
  getExecutionJob,
  listExecutionJobs,
  updateExecutionJobStatus,
  type CreateExecutionJobInput,
} from "../repositories/jobs";

export {
  createDeployment,
  deleteDeployment,
  getDeployment,
  listDeployments,
  updateDeploymentStatus,
  type CreateDeploymentInput,
} from "../repositories/deployments";

export {
  listAuditEvents,
  recordAuditEvent,
  type RecordAuditEventInput,
} from "../repositories/audit";

export {
  createApplicationVersion,
  deleteApplicationVersion,
  getApplicationVersion,
  getPublishedApplicationVersion,
  listApplicationVersions,
  updateApplicationVersion,
  type CreateApplicationVersionInput,
} from "../repositories/application-versions";

export {
  createArtifactVersion,
  deleteArtifactVersion,
  getArtifactVersion,
  listArtifactVersions,
  updateArtifactVersion,
  type CreateArtifactVersionInput,
} from "../repositories/artifact-versions";

export {
  createKnowledgeSource,
  deleteKnowledgeSource,
  getKnowledgeSource,
  listKnowledgeSources,
  updateKnowledgeSource,
  type CreateKnowledgeSourceInput,
} from "../repositories/knowledge-sources";

export {
  createKnowledgeChunk,
  deleteKnowledgeChunk,
  deleteKnowledgeChunksBySource,
  getKnowledgeChunk,
  listKnowledgeChunksBySource,
  type CreateKnowledgeChunkInput,
} from "../repositories/knowledge-chunks";
