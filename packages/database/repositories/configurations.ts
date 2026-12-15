import type { DatabaseClient, Filter, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readJsonValue,
  readString,
  readTimestamp,
  selectMany,
  updateRow,
} from "./support";
import type { Configuration, ConfigurationEnvironment, JsonValue } from "../types/entities";

function toConfiguration(row: Row): Configuration {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    environment: readString(row, "environment") as ConfigurationEnvironment,
    key: readString(row, "key"),
    value: readJsonValue(row, "value"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type SetConfigurationInput = {
  applicationId: string;
  environment: ConfigurationEnvironment;
  key: string;
  value: JsonValue;
  createdBy: string;
};

/** Inserts a setting or replaces the value of an existing key. */
export async function setConfiguration(
  client: DatabaseClient,
  input: SetConfigurationInput,
): Promise<DatabaseResult<Configuration>> {
  const result = await client.upsert(
    "configurations",
    {
      application_id: input.applicationId,
      environment: input.environment,
      key: input.key,
      value: input.value,
      created_by: input.createdBy,
    },
    { onConflict: "application_id,environment,key" },
  );
  if (!result.ok) return result;
  return { ok: true, data: toConfiguration(result.data) };
}

export async function listConfigurations(
  client: DatabaseClient,
  applicationId: string,
  environment?: ConfigurationEnvironment,
): Promise<DatabaseResult<Configuration[]>> {
  const match: Filter = { application_id: applicationId };
  if (environment) match.environment = environment;
  return selectMany(
    client,
    "configurations",
    { match, orderBy: { column: "key", ascending: true } },
    toConfiguration,
  );
}

export async function updateConfigurationValue(
  client: DatabaseClient,
  configurationId: string,
  value: JsonValue,
): Promise<DatabaseResult<Configuration>> {
  return updateRow(client, "configurations", { id: configurationId }, { value }, toConfiguration);
}

export async function deleteConfiguration(
  client: DatabaseClient,
  configurationId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "configurations", { id: configurationId });
}
