import type { AiTask } from "@genpilot/ai-engine";

export const CHAT_MODES = ["thinking", "coding", "creative"] as const;

export type ChatMode = (typeof CHAT_MODES)[number];

export type ChatModeConfig = {
  id: ChatMode;
  label: string;
  description: string;
  task: AiTask;
  temperature: number;
  maxTokens: number;
  instruction: string;
};

export const CHAT_MODE_CONFIG: Readonly<Record<ChatMode, ChatModeConfig>> = {
  thinking: {
    id: "thinking",
    label: "Thinking",
    description: "Analiza con calma, planea y explica el razonamiento.",
    task: "reasoning",
    temperature: 0.2,
    maxTokens: 4096,
    instruction:
      "You are GenPilot in Thinking mode. Analyze the request carefully, break it into steps, state assumptions explicitly and give a reasoned, verifiable answer. Prefer accuracy over speed.",
  },
  coding: {
    id: "coding",
    label: "Coding",
    description: "Escribe y revisa código con foco técnico.",
    task: "code",
    temperature: 0.15,
    maxTokens: 8192,
    instruction:
      "You are GenPilot in Coding mode. Write correct, maintainable code. Respect the project stack and conventions. Show complete file paths, call out risks and keep explanations short.",
  },
  creative: {
    id: "creative",
    label: "Creative",
    description: "Propone ideas, textos y diseños con más libertad.",
    task: "chat",
    temperature: 0.8,
    maxTokens: 4096,
    instruction:
      "You are GenPilot in Creative mode. Explore several options, use vivid and clear language and turn ideas into concrete proposals that fit the current project.",
  },
};

export function isChatMode(value: string): value is ChatMode {
  return (CHAT_MODES as readonly string[]).includes(value);
}
