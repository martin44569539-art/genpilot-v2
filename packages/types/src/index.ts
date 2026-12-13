export type Environment = "development" | "test" | "production";

export type AppEnvironment = {
  env: Environment;
  appUrl: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceRoleKey?: string;
};
