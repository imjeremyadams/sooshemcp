import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SooshieClient } from "../client.js";
import { registerWorkspaceTools } from "../tools/workspaces.js";

function createMockClient() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
    requestSSE: vi.fn(),
  } as unknown as SooshieClient;
}

function captureTools(client: SooshieClient) {
  const tools: Record<string, { description: string; schema: unknown; handler: Function }> = {};
  const mockServer = {
    tool: (...args: unknown[]) => {
      if (args.length === 4) {
        const [name, description, schema, handler] = args as [string, string, unknown, Function];
        tools[name] = { description, schema, handler };
      } else {
        const [name, schema, handler] = args as [string, unknown, Function];
        tools[name] = { description: "", schema, handler };
      }
    },
  } as unknown as McpServer;
  registerWorkspaceTools(mockServer, client);
  return tools;
}

describe("Workspace tools", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient() as any;
  });

  it("registers all workspace tools", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["list_workspaces"]).toBeDefined();
    expect(tools["get_workspace"]).toBeDefined();
  });

  it("tools have description strings", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["list_workspaces"].description).toBeTruthy();
    expect(tools["get_workspace"].description).toBeTruthy();
  });

  it("list_workspaces calls GET /api/v1/workspace/list", async () => {
    (client.get as any).mockResolvedValue({ data: [] });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["list_workspaces"].handler({});
    expect(client.get).toHaveBeenCalledWith("/api/v1/workspace/list");
  });

  it("get_workspace calls GET /api/v1/workspace", async () => {
    (client.get as any).mockResolvedValue({ data: { id: "w1", name: "Test" } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["get_workspace"].handler({});
    expect(client.get).toHaveBeenCalledWith("/api/v1/workspace");
  });
});
