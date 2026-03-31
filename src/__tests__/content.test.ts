import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SooshieClient } from "../client.js";
import { registerContentTools } from "../tools/content.js";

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
  registerContentTools(mockServer, client);
  return tools;
}

describe("Content tools", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient() as any;
  });

  it("registers all content tools", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["generate_content"]).toBeDefined();
    expect(tools["get_best_times"]).toBeDefined();
  });

  it("tools have description strings", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["generate_content"].description).toBeTruthy();
    expect(tools["get_best_times"].description).toBeTruthy();
  });

  it("generate_content calls requestSSE on /api/v1/ai/generate", async () => {
    (client.requestSSE as any).mockResolvedValue("Generated content about cats");
    const tools = captureTools(client as unknown as SooshieClient);
    const result = await tools["generate_content"].handler({
      prompt: "Write a tweet about cats",
      tone: "casual",
      platforms: ["twitter"],
    });
    expect(client.requestSSE).toHaveBeenCalledWith("/api/v1/ai/generate", {
      prompt: "Write a tweet about cats",
      tone: "casual",
      platforms: ["twitter"],
    });
    expect(result.content[0].text).toBe("Generated content about cats");
  });

  it("get_best_times calls GET /api/v1/best-times", async () => {
    (client.get as any).mockResolvedValue({ data: { slots: [] } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["get_best_times"].handler({ platform: "twitter" });
    expect(client.get).toHaveBeenCalledWith("/api/v1/best-times", { platform: "twitter" });
  });
});
