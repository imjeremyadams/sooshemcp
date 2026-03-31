import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SooshieClient } from "../client.js";
import { registerAccountTools } from "../tools/accounts.js";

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
  registerAccountTools(mockServer, client);
  return tools;
}

describe("Account tools", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient() as any;
  });

  it("registers all account tools", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["list_accounts"]).toBeDefined();
    expect(tools["check_account_health"]).toBeDefined();
  });

  it("tools have description strings", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["list_accounts"].description).toBeTruthy();
    expect(tools["check_account_health"].description).toBeTruthy();
  });

  it("list_accounts calls GET /api/v1/accounts", async () => {
    (client.get as any).mockResolvedValue({ data: [] });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["list_accounts"].handler({});
    expect(client.get).toHaveBeenCalledWith("/api/v1/accounts", {});
  });

  it("check_account_health calls GET /api/v1/accounts/:id/health", async () => {
    (client.get as any).mockResolvedValue({ data: { status: "connected" } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["check_account_health"].handler({ account_id: "abc" });
    expect(client.get).toHaveBeenCalledWith("/api/v1/accounts/abc/health");
  });
});
