export {
  chatFailure,
  databaseResult,
  validationFailure,
  type ChatError,
  type ChatErrorCode,
  type ChatResult,
} from "./result";

export {
  CHAT_MODES,
  CHAT_MODE_CONFIG,
  isChatMode,
  type ChatMode,
  type ChatModeConfig,
} from "../context/modes";

export {
  DEFAULT_CONTEXT_CHAR_BUDGET,
  buildChatContext,
  buildSystemPrompt,
  type BuildContextInput,
  type ChatContext,
  type ContextAttachment,
  type ContextAttachmentKind,
} from "../context/builder";

export {
  CONVERSATION_TITLE_MAX_LENGTH,
  DEFAULT_CONVERSATION_TITLE,
  createConversation,
  deleteConversation,
  getConversationDetails,
  listConversations,
  renameConversation,
  setConversationStatus,
  updateConversationLinks,
  type ConversationDetails,
  type CreateConversationCommand,
  type UpdateConversationLinksCommand,
} from "../conversations/chat-conversations";

export {
  MESSAGE_MAX_LENGTH,
  REQUEST_ID_MAX_LENGTH,
  beginUserMessage,
  checkRequestId,
  createAssistantDraft,
  deleteMessage,
  editMessage,
  finalizeAssistantMessage,
  recoverInterruptedMessages,
  type BeginUserMessageInput,
  type BeginUserMessageResult,
  type CreateAssistantDraftInput,
  type EditMessageInput,
  type FinalizeAssistantInput,
} from "../messages/chat-messages";

export {
  listChatProviders,
  streamChatCompletion,
  type ChatModelOption,
  type ChatProviderOption,
  type StreamChatInput,
} from "../provider-adapters/chat-providers";

export {
  runChatTurn,
  type ChatTurnEvent,
  type ChatTurnResult,
  type RunChatTurnInput,
} from "../chat/run-chat-turn";
