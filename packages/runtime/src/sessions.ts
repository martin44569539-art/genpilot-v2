import type { VisitorSession } from "./types";

export class VisitorSessionManager {
  private readonly sessions = new Map<string, VisitorSession>();

  create(applicationId: string, visitorId: string, ttlMs: number): VisitorSession {
    const now = new Date();
    const session: VisitorSession = {
      id: `${applicationId}:${visitorId}:${now.getTime()}`,
      applicationId,
      visitorId,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
      requestCount: 0,
      tokenCount: 0,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  get(sessionId: string): VisitorSession | null {
    return this.sessions.get(sessionId) ?? null;
  }

  isExpired(session: VisitorSession, now = new Date()): boolean {
    return new Date(session.expiresAt).getTime() < now.getTime();
  }

  increment(sessionId: string, tokens = 0): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    session.requestCount += 1;
    session.tokenCount += tokens;
  }

  revoke(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  list(applicationId: string): VisitorSession[] {
    return [...this.sessions.values()].filter((s) => s.applicationId === applicationId);
  }
}
