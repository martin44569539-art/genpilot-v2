import { describe, expect, it } from "vitest";
import { createAuditEvent, createAuditRecorder } from "@genpilot/security";

describe("audit events", () => {
  it("masks the address and stamps the time", () => {
    const event = createAuditEvent(
      { action: "auth.sign_in", outcome: "success", actorEmail: "martin@example.com" },
      new Date("2026-12-14T10:00:00Z"),
    );
    expect(event).toEqual({
      action: "auth.sign_in",
      outcome: "success",
      at: "2026-12-14T10:00:00.000Z",
      actorId: null,
      actorEmail: "m***@example.com",
      reason: null,
      requestId: null,
    });
  });

  it("keeps every event in memory", async () => {
    const recorder = createAuditRecorder();
    await recorder.record({ action: "auth.sign_out", outcome: "success" });
    await recorder.record({
      action: "auth.sign_in_failed",
      outcome: "failure",
      reason: "not_operator",
    });
    expect(recorder.events().map((event) => event.action)).toEqual([
      "auth.sign_out",
      "auth.sign_in_failed",
    ]);
  });

  it("survives a sink that fails", async () => {
    const written: string[] = [];
    const recorder = createAuditRecorder({
      write(event) {
        written.push(event.action);
        throw new Error("sink is down");
      },
    });
    await expect(
      recorder.record({ action: "access.denied", outcome: "failure" }),
    ).resolves.toBeUndefined();
    expect(written).toEqual(["access.denied"]);
    expect(recorder.events()).toHaveLength(1);
  });
});
