import type { AiModelSelection, AiTask } from "../core/types.js";

export interface AiPreferencesStore {
  get(task: AiTask): AiModelSelection | undefined;
  set(task: AiTask, selection: AiModelSelection): void;
  delete(task: AiTask): void;
  all(): AiModelSelection[];
  clear(): void;
}

export class InMemoryAiPreferences implements AiPreferencesStore {
  private entries = new Map<AiTask, AiModelSelection>();

  get(task: AiTask): AiModelSelection | undefined {
    return this.entries.get(task);
  }

  set(task: AiTask, selection: AiModelSelection): void {
    this.entries.set(task, selection);
  }

  delete(task: AiTask): void {
    this.entries.delete(task);
  }

  all(): AiModelSelection[] {
    return [...this.entries.values()];
  }

  clear(): void {
    this.entries.clear();
  }
}

export function createPreferencesStore(
  initial: readonly AiModelSelection[] = [],
): AiPreferencesStore {
  const store = new InMemoryAiPreferences();
  for (const entry of initial) store.set(entry.task, entry);
  return store;
}

export function createAiPreferences(initial?: readonly AiModelSelection[]): AiPreferencesStore {
  return createPreferencesStore(initial);
}

export type AiPreferences = AiPreferencesStore;
