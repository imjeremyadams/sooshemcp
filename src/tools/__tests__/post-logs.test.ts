import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerPostLogTools } from "../post-logs.js";

describe("post-logs tools", () => {
  const mockClient = {
    get: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = {
      tool: vi.fn(),
    } as any;
    registerPostLogTools(mockServer as any, mockClient);
  });

  describe("get_post_logs tool", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[0][3];
    });

    it("calls GET with post_id in URL", async () => {
      mockClient.get.mockResolvedValue({ data: [{ event: "created" }, { event: "published" }] });

      const result = await handler({ post_id: "post-123" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts/post-123/logs");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data).toHaveLength(2);
      expect(parsed.data[0].event).toBe("created");
    });
  });

  describe("get_failed_post_count tool", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[1][3];
    });

    it("calls GET with correct URL and no additional args", async () => {
      mockClient.get.mockResolvedValue({ data: { count: 3 } });

      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts/failed/count");
      expect(mockClient.get).toHaveBeenCalledTimes(1);

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.count).toBe(3);
    });
  });
});
