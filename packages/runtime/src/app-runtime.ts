import type { AppRun, ResourceLimits } from "./types";

export type ProcessHandle = {
  pid: number;
  kill: () => void;
};

export interface ProcessManager {
  start(command: string[], env: Record<string, string>): Promise<ProcessHandle>;
  stop(pid: number): Promise<void>;
}

export class InMemoryProcessManager implements ProcessManager {
  private nextPid = 1000;
  private readonly running = new Set<number>();

  async start(_command: string[], _env: Record<string, string>): Promise<ProcessHandle> {
    const pid = this.nextPid++;
    this.running.add(pid);
    return { pid, kill: () => this.running.delete(pid) };
  }

  async stop(pid: number): Promise<void> {
    this.running.delete(pid);
  }

  isRunning(pid: number): boolean {
    return this.running.has(pid);
  }
}

export class AppRuntime {
  private readonly runs = new Map<string, AppRun>();
  private readonly processManager: ProcessManager;
  private readonly limits: ResourceLimits;

  constructor(processManager: ProcessManager, limits: ResourceLimits) {
    this.processManager = processManager;
    this.limits = limits;
  }

  async start(applicationId: string): Promise<AppRun> {
    const id = `${applicationId}-${Date.now()}`;
    const handle = await this.processManager.start(["node", "server.js"], {});
    const run: AppRun = {
      id,
      applicationId,
      state: "running",
      startedAt: new Date().toISOString(),
      stoppedAt: null,
      logs: [],
      pid: handle.pid,
    };
    this.runs.set(id, run);
    return run;
  }

  log(runId: string, level: "info" | "warn" | "error", message: string): void {
    const run = this.runs.get(runId);
    if (!run) return;
    run.logs.push({ level, message, at: new Date().toISOString() });
  }

  async stop(runId: string): Promise<boolean> {
    const run = this.runs.get(runId);
    if (!run || run.pid === null) return false;
    await this.processManager.stop(run.pid);
    run.state = "stopped";
    run.stoppedAt = new Date().toISOString();
    return true;
  }

  crash(runId: string, reason: string): void {
    const run = this.runs.get(runId);
    if (!run) return;
    run.state = "crashed";
    this.log(runId, "error", reason);
  }

  get(runId: string): AppRun | null {
    return this.runs.get(runId) ?? null;
  }

  list(applicationId: string): AppRun[] {
    return [...this.runs.values()].filter((run) => run.applicationId === applicationId);
  }

  limitsFor(): ResourceLimits {
    return this.limits;
  }
}
