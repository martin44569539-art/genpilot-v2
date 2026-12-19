import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import type { SecretRecord } from "./types";

export class SecretStore {
  private readonly records = new Map<string, SecretRecord>();
  private readonly key: Buffer;

  constructor(masterKey: string) {
    this.key = scryptSync(masterKey, "genpilot-runtime", 32);
  }

  set(applicationId: string, name: string, value: string): SecretRecord {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    const payload = Buffer.concat([iv, tag, encrypted]).toString("base64");
    const record: SecretRecord = {
      id: `${applicationId}:${name}`,
      applicationId,
      name,
      encryptedValue: payload,
      createdAt: new Date().toISOString(),
    };
    this.records.set(record.id, record);
    return record;
  }

  get(applicationId: string, name: string): string | null {
    const record = this.records.get(`${applicationId}:${name}`);
    if (!record) return null;
    const payload = Buffer.from(record.encryptedValue, "base64");
    const iv = payload.subarray(0, 12);
    const tag = payload.subarray(12, 28);
    const encrypted = payload.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", this.key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  }

  delete(applicationId: string, name: string): boolean {
    return this.records.delete(`${applicationId}:${name}`);
  }

  list(applicationId: string): string[] {
    return [...this.records.values()]
      .filter((record) => record.applicationId === applicationId)
      .map((record) => record.name);
  }
}
