import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SooshieClient } from "../client.js";
import { registerPostTools } from "../tools/posts.js";

// We'll test the tool handlers by capturing what gets registered
// and calling the handlers directly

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
  registerPostTools(mockServer, client);
  return tools;
}

describe("Post tools", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient() as any;
  });

  it("registers all post tools", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    expect(tools["list_posts"]).toBeDefined();
    expect(tools["get_post"]).toBeDefined();
    expect(tools["create_post"]).toBeDefined();
    expect(tools["update_post"]).toBeDefined();
    expect(tools["schedule_post"]).toBeDefined();
    expect(tools["publish_post"]).toBeDefined();
  });

  it("tools have description strings", () => {
    const tools = captureTools(client as unknown as SooshieClient);
    for (const name of Object.keys(tools)) {
      expect(tools[name].description).toBeTruthy();
    }
  });

  it("list_posts calls GET /api/v1/posts", async () => {
    (client.get as any).mockResolvedValue({ data: [], pagination: { next_cursor: null, limit: 20 } });
    const tools = captureTools(client as unknown as SooshieClient);
    const result = await tools["list_posts"].handler({ status: "draft", limit: "10" });
    expect(client.get).toHaveBeenCalledWith("/api/v1/posts", { status: "draft", limit: "10" });
    expect(result).toHaveProperty("content");
  });

  it("get_post calls GET /api/v1/posts/:id", async () => {
    (client.get as any).mockResolvedValue({ data: { id: "123", content: "Hello" } });
    const tools = captureTools(client as unknown as SooshieClient);
    const result = await tools["get_post"].handler({ post_id: "123" });
    expect(client.get).toHaveBeenCalledWith("/api/v1/posts/123");
    expect(result).toHaveProperty("content");
  });

  it("create_post calls POST /api/v1/posts", async () => {
    (client.post as any).mockResolvedValue({ data: { id: "123", status: "draft" } });
    const tools = captureTools(client as unknown as SooshieClient);
    const result = await tools["create_post"].handler({ content: "Hello world", targets: ["acc-1"] });
    expect(client.post).toHaveBeenCalledWith("/api/v1/posts", { content: "Hello world", targets: ["acc-1"] });
    expect(result).toHaveProperty("content");
  });

  it("update_post calls PATCH /api/v1/posts/:id", async () => {
    (client.patch as any).mockResolvedValue({ data: { id: "123", content: "Updated" } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["update_post"].handler({ post_id: "123", content: "Updated", targets: ["acc-2"] });
    expect(client.patch).toHaveBeenCalledWith("/api/v1/posts/123", { content: "Updated", targets: ["acc-2"] });
  });

  it("schedule_post calls PATCH /api/v1/posts/:id", async () => {
    (client.patch as any).mockResolvedValue({ data: { id: "123", status: "scheduled" } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["schedule_post"].handler({ post_id: "123", scheduled_for: "2026-03-15T10:00:00Z" });
    expect(client.patch).toHaveBeenCalledWith("/api/v1/posts/123", { scheduled_for: "2026-03-15T10:00:00Z" });
  });

  it("publish_post calls POST /api/v1/posts/:id/publish", async () => {
    (client.post as any).mockResolvedValue({ data: { id: "123", status: "published" } });
    const tools = captureTools(client as unknown as SooshieClient);
    await tools["publish_post"].handler({ post_id: "123" });
    expect(client.post).toHaveBeenCalledWith("/api/v1/posts/123/publish");
  });
});
