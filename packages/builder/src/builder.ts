import {
  createAgent,
  createAgentTool,
  createArtifact,
  createBuildRequest,
  updateBuildRequestStatus,
  type Agent,
  type AgentRole,
  type DatabaseClient,
  type DatabaseErrorCode,
} from "@genpilot/database";
import { createApplication as createManagedApplication } from "@genpilot/project-manager";
import { isUuid, slugify, type DataIssue } from "@genpilot/shared";
import { managerFailure, validationFailure, type ManagerResult } from "@genpilot/project-manager";

export const APPLICATION_KINDS = [
  "landing",
  "institutional",
  "portfolio",
  "blog",
  "store",
  "saas",
  "dashboard",
  "admin",
  "auth-app",
  "data-app",
  "ai-app",
] as const;

export type ApplicationKind = (typeof APPLICATION_KINDS)[number];

export function isApplicationKind(value: string): value is ApplicationKind {
  return (APPLICATION_KINDS as readonly string[]).includes(value);
}

export type ToolDefinition = {
  key: string;
  name: string;
  description: string;
  category: string;
  defaultApproval: "auto" | "manual";
};

export const TOOL_CATALOG: readonly ToolDefinition[] = [
  {
    key: "search_knowledge",
    name: "Buscar conocimiento",
    description: "Consulta la base de conocimiento de la aplicación.",
    category: "knowledge",
    defaultApproval: "auto",
  },
  {
    key: "list_products",
    name: "Listar productos",
    description: "Lista productos de la tienda.",
    category: "commerce",
    defaultApproval: "auto",
  },
  {
    key: "create_lead",
    name: "Crear lead",
    description: "Registra un lead de contacto.",
    category: "crm",
    defaultApproval: "manual",
  },
  {
    key: "send_email",
    name: "Enviar email",
    description: "Envía un email al visitante.",
    category: "communication",
    defaultApproval: "manual",
  },
  {
    key: "query_database",
    name: "Consultar base de datos",
    description: "Ejecuta una consulta autorizada.",
    category: "data",
    defaultApproval: "manual",
  },
];

export type ParsedBuildInstruction = {
  kind: ApplicationKind;
  name: string;
  features: string[];
  agentRole: AgentRole;
  agentTools: string[];
};

const KIND_KEYWORDS: Record<ApplicationKind, readonly string[]> = {
  landing: ["landing", "página de aterrizaje", "landing page"],
  institutional: ["institucional", "corporativa", "empresa"],
  portfolio: ["portfolio", "portafolio"],
  blog: ["blog", "artículos"],
  store: ["tienda", "ecommerce", "e-commerce", "shop"],
  saas: ["saas", "software como servicio"],
  dashboard: ["dashboard", "panel"],
  admin: ["admin", "administración", "backoffice"],
  "auth-app": ["autenticación", "login", "registro"],
  "data-app": ["base de datos", "datos"],
  "ai-app": ["asistente", "chatbot", "agente ia", "ia"],
};

const AGENT_ROLE_BY_KIND: Record<ApplicationKind, AgentRole> = {
  landing: "informative",
  institutional: "informative",
  portfolio: "informative",
  blog: "informative",
  store: "sales",
  saas: "assistant",
  dashboard: "internal",
  admin: "internal",
  "auth-app": "support",
  "data-app": "specialist",
  "ai-app": "assistant",
};

const TOOLS_BY_KIND: Record<ApplicationKind, readonly string[]> = {
  landing: ["search_knowledge"],
  institutional: ["search_knowledge"],
  portfolio: ["search_knowledge"],
  blog: ["search_knowledge"],
  store: ["search_knowledge", "list_products", "create_lead"],
  saas: ["search_knowledge", "create_lead", "send_email"],
  dashboard: ["query_database", "search_knowledge"],
  admin: ["query_database", "search_knowledge"],
  "auth-app": ["search_knowledge"],
  "data-app": ["query_database", "search_knowledge"],
  "ai-app": ["search_knowledge"],
};

export function parseBuildInstruction(prompt: string): ParsedBuildInstruction {
  const text = prompt.trim().toLowerCase();
  let kind: ApplicationKind = "landing";
  for (const candidate of APPLICATION_KINDS) {
    if (KIND_KEYWORDS[candidate].some((keyword) => text.includes(keyword))) {
      kind = candidate;
      break;
    }
  }

  const features: string[] = [];
  if (text.includes("auth") || text.includes("autenticación") || text.includes("login"))
    features.push("auth");
  if (text.includes("base de datos") || text.includes("datos")) features.push("database");
  if (text.includes("chat") || text.includes("asistente")) features.push("assistant");
  if (text.includes("responsive") || text.includes("móvil")) features.push("responsive");

  const nameMatch = prompt.match(/(?:llamad[oa]|nombre|app)\s+["']?([A-Za-z0-9 _-]{2,40})["']?/i);
  const name = nameMatch?.[1]?.trim() ?? "Nueva aplicación";

  return {
    kind,
    name,
    features,
    agentRole: AGENT_ROLE_BY_KIND[kind],
    agentTools: [...TOOLS_BY_KIND[kind]],
  };
}

export type BuildPlanStep = {
  id: string;
  title: string;
  description: string;
};

export type BuildPlan = {
  kind: ApplicationKind;
  name: string;
  features: string[];
  steps: BuildPlanStep[];
  agentRole: AgentRole;
  agentTools: string[];
};

export function planBuild(parsed: ParsedBuildInstruction): BuildPlan {
  const steps: BuildPlanStep[] = [
    {
      id: "requirements",
      title: "Analizar requisitos",
      description: "Convertir la instrucción en requisitos estructurados.",
    },
    {
      id: "structure",
      title: "Crear estructura del proyecto",
      description: `Generar la base para una aplicación de tipo ${parsed.kind}.`,
    },
    {
      id: "pages",
      title: "Generar páginas y componentes",
      description: "Crear las páginas principales y componentes reutilizables.",
    },
    {
      id: "navigation",
      title: "Configurar navegación",
      description: "Definir rutas y menús de navegación.",
    },
    {
      id: "agent",
      title: "Crear agente IA",
      description: `Crear el agente principal con rol ${parsed.agentRole}.`,
    },
    {
      id: "tools",
      title: "Asociar herramientas",
      description: "Registrar las herramientas autorizadas del agente.",
    },
    {
      id: "persist",
      title: "Persistir configuración",
      description: "Guardar la aplicación, el agente y sus herramientas.",
    },
  ];
  if (parsed.features.includes("auth")) {
    steps.splice(3, 0, {
      id: "auth",
      title: "Configurar autenticación",
      description: "Añadir flujos de registro e inicio de sesión.",
    });
  }
  if (parsed.features.includes("database")) {
    steps.splice(3, 0, {
      id: "data",
      title: "Configurar base de datos",
      description: "Definir el modelo de datos de la aplicación.",
    });
  }
  return {
    kind: parsed.kind,
    name: parsed.name,
    features: parsed.features,
    steps,
    agentRole: parsed.agentRole,
    agentTools: parsed.agentTools,
  };
}

export type PageSpec = { route: string; name: string; sections: string[] };
export type ComponentSpec = { name: string; props: string[] };
export type BuildRequirements = {
  pages: PageSpec[];
  components: ComponentSpec[];
  entities: string[];
};

export function deriveRequirements(parsed: ParsedBuildInstruction): BuildRequirements {
  const pages: PageSpec[] = [
    { route: "", name: "Home", sections: ["Hero", "Features", "CallToAction"] },
  ];
  const components: ComponentSpec[] = [{ name: "Hero", props: ["title"] }];
  const entities: string[] = [];

  if (parsed.features.includes("auth")) {
    pages.push({ route: "login", name: "Login", sections: ["LoginForm"] });
    components.push({ name: "LoginForm", props: ["onSubmit"] });
  }
  if (parsed.kind === "store" || parsed.features.includes("database")) {
    pages.push({
      route: "items",
      name: parsed.kind === "store" ? "Products" : "Items",
      sections: ["ItemList", "ItemCard"],
    });
    components.push({ name: "ItemCard", props: ["name", "value"] });
    entities.push(parsed.kind === "store" ? "Product" : "Item");
  }
  if (parsed.kind === "blog") {
    pages.push({ route: "posts", name: "Posts", sections: ["PostList", "PostCard"] });
    components.push({ name: "PostCard", props: ["title", "excerpt"] });
    entities.push("Post");
  }
  if (parsed.kind === "dashboard" || parsed.kind === "admin") {
    pages.push({ route: "dashboard", name: "Dashboard", sections: ["StatsGrid", "DataTable"] });
    components.push({ name: "StatsGrid", props: ["items"] });
    components.push({ name: "DataTable", props: ["rows"] });
    entities.push("Record");
  }
  if (parsed.kind === "saas") {
    pages.push({ route: "pricing", name: "Pricing", sections: ["PricingTable"] });
    pages.push({ route: "features", name: "Features", sections: ["FeatureGrid"] });
    components.push({ name: "PricingTable", props: ["plans"] });
    components.push({ name: "FeatureGrid", props: ["features"] });
  }
  if (parsed.features.includes("assistant")) {
    components.push({ name: "AssistantWidget", props: ["agentId"] });
  }

  return { pages, components, entities };
}

export function generateFiles(parsed: ParsedBuildInstruction): GeneratedFile[] {
  const name = parsed.name;
  const requirements = deriveRequirements(parsed);
  const files: GeneratedFile[] = [];

  files.push({
    path: "app/layout.tsx",
    kind: "layout",
    content: `import type { Metadata } from "next";\n\nexport const metadata: Metadata = { title: "${name}", description: "Generado por GenPilot" };\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="es">\n      <body>{children}</body>\n    </html>\n  );\n}\n`,
  });

  for (const page of requirements.pages) {
    const routePath = page.route === "" ? "app/page.tsx" : `app/${page.route}/page.tsx`;
    const depth = page.route === "" ? 1 : page.route.split("/").filter(Boolean).length + 1;
    const relativePrefix = Array.from({ length: depth }, () => "..").join("/");
    const sectionImports = page.sections
      .map((section) => `import { ${section} } from "${relativePrefix}/components/${section}";`)
      .join("\n");
    const sectionTags = page.sections.map((section) => `      <${section} />`).join("\n");
    files.push({
      path: routePath,
      kind: "page",
      content: `${sectionImports}\n\nexport default function ${page.name}Page() {\n  return (\n    <main>\n${sectionTags}\n    </main>\n  );\n}\n`,
    });
  }

  for (const component of requirements.components) {
    const propsType =
      component.props.length > 0
        ? `{ ${component.props.map((prop) => `${prop}: string`).join("; ")} }`
        : "Record<string, never>";
    files.push({
      path: `components/${component.name}.tsx`,
      kind: "component",
      content: `export function ${component.name}(props: ${propsType}) {\n  return (\n    <section className="${component.name.toLowerCase()}">\n      <h2>${component.name}</h2>\n    </section>\n  );\n}\n`,
    });
  }

  if (requirements.entities.length > 0) {
    files.push({
      path: "lib/types.ts",
      kind: "config",
      content:
        requirements.entities
          .map(
            (entity) => `export type ${entity} = { id: string; name: string; createdAt: string };`,
          )
          .join("\n") + "\n",
    });
  }

  files.push({
    path: "package.json",
    kind: "config",
    content: JSON.stringify(
      {
        name: name.toLowerCase().replace(/\s+/g, "-"),
        version: "0.1.0",
        private: true,
        scripts: { dev: "next dev", build: "next build", start: "next start" },
        dependencies: { next: "^15.0.0", react: "^19.0.0", "react-dom": "^19.0.0" },
      },
      null,
      2,
    ),
  });

  return files;
}

export type BuildRequestInput = {
  projectId: string;
  prompt: string;
  requestedBy: string;
  conversationId?: string;
};

export type GeneratedFile = {
  path: string;
  content: string;
  kind: "page" | "component" | "layout" | "config";
};

export type BuildResult = {
  application: { id: string; name: string; slug: string };
  agent: Agent;
  tools: string[];
  buildRequestId: string;
  plan: BuildPlan;
  generatedFiles: GeneratedFile[];
};

export async function executeBuild(
  client: DatabaseClient,
  input: BuildRequestInput,
): Promise<ManagerResult<BuildResult>> {
  const issues: DataIssue[] = [];
  if (!isUuid(input.projectId)) issues.push({ field: "projectId", message: "Proyecto no válido." });
  if (!isUuid(input.requestedBy)) issues.push({ field: "name", message: "Usuario no válido." });
  if (input.prompt.trim().length === 0)
    issues.push({ field: "content", message: "Escribe una instrucción." });
  if (issues.length > 0) return validationFailure(issues);

  const parsed = parseBuildInstruction(input.prompt);
  const plan = planBuild(parsed);
  const generatedFiles = generateFiles(parsed);

  const buildRequest = await createBuildRequest(client, {
    projectId: input.projectId,
    prompt: input.prompt,
    requestedBy: input.requestedBy,
    conversationId: input.conversationId ?? null,
  });
  if (!buildRequest.ok) return managerFailure(buildRequest.error.code);

  const createdApp = await createManagedApplication(client, {
    projectId: input.projectId,
    name: parsed.name,
    slug: slugify(parsed.name),
    framework: "next",
    createdBy: input.requestedBy,
  });
  if (!createdApp.ok) {
    await updateBuildRequestStatus(client, buildRequest.data.id, "failed");
    if (createdApp.error.code === "validation") {
      return validationFailure(createdApp.error.issues ?? []);
    }
    return managerFailure(createdApp.error.code as DatabaseErrorCode);
  }

  const agent = await createAgent(client, {
    applicationId: createdApp.data.id,
    name: `${parsed.name} Assistant`,
    description: `Agente principal de ${parsed.name}.`,
    role: parsed.agentRole,
    instructions: `Eres el asistente de ${parsed.name}. Ayuda a los usuarios con sus consultas.`,
    objective: `Asistir a los usuarios de ${parsed.name}.`,
    isPrimary: true,
    createdBy: input.requestedBy,
  });
  if (!agent.ok) {
    await updateBuildRequestStatus(client, buildRequest.data.id, "failed");
    return managerFailure(agent.error.code);
  }

  const toolKeys: string[] = [];
  for (const toolKey of parsed.agentTools) {
    const tool = await createAgentTool(client, {
      agentId: agent.data.id,
      toolKey,
      approvalMode: TOOL_CATALOG.find((item) => item.key === toolKey)?.defaultApproval ?? "manual",
    });
    if (tool.ok) toolKeys.push(toolKey);
  }

  for (const file of generatedFiles) {
    await createArtifact(client, {
      applicationId: createdApp.data.id,
      buildRequestId: buildRequest.data.id,
      kind: "file",
      name: file.path,
      storagePath: `generated/${createdApp.data.id}/${file.path}`,
      mimeType: file.path.endsWith(".json") ? "application/json" : "text/plain",
      sizeBytes: file.content.length,
      createdBy: input.requestedBy,
    });
  }

  await updateBuildRequestStatus(client, buildRequest.data.id, "succeeded");

  return {
    ok: true,
    data: {
      application: {
        id: createdApp.data.id,
        name: createdApp.data.name,
        slug: createdApp.data.slug,
      },
      agent: agent.data,
      tools: toolKeys,
      buildRequestId: buildRequest.data.id,
      plan,
      generatedFiles,
    },
  };
}
