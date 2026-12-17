export type PromptVariable = string | number | boolean;

export type PromptTemplate = {
  id: string;
  name: string;
  description?: string;
  system?: string;
  template: string;
  variables?: readonly string[];
};

export const PROMPT_TEMPLATES: readonly PromptTemplate[] = [
  {
    id: "chat.default",
    name: "Default chat",
    description: "A neutral assistant prompt.",
    system: "You are a helpful assistant. Answer clearly and concisely.",
    template: "{{input}}",
    variables: ["input"],
  },
  {
    id: "code.review",
    name: "Code review",
    description: "Review code for bugs and improvements.",
    system: "You are a senior software engineer. Review the code carefully.",
    template: "Review this code:\n\n{{code}}",
    variables: ["code"],
  },
  {
    id: "summarize.default",
    name: "Summarize",
    description: "Summarize the supplied text.",
    system: "You summarize text accurately and briefly.",
    template: "Summarize the following text:\n\n{{text}}",
    variables: ["text"],
  },
];

export function getPrompt(id: string): PromptTemplate | undefined {
  return PROMPT_TEMPLATES.find((prompt) => prompt.id === id);
}

export function renderPrompt(
  promptOrTemplate: PromptTemplate | string,
  variables: Readonly<Record<string, PromptVariable>> = {},
): string {
  const template =
    typeof promptOrTemplate === "string" ? promptOrTemplate : promptOrTemplate.template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const value = variables[key];
    return value === undefined ? "" : String(value);
  });
}

export function renderPromptTemplate(
  id: string,
  variables: Readonly<Record<string, PromptVariable>> = {},
): string | undefined {
  const prompt = getPrompt(id);
  if (!prompt) return undefined;
  return renderPrompt(prompt, variables);
}
