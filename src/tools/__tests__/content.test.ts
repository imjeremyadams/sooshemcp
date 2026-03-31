import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerContentTools } from "../content.js";

describe("content tools", () => {
  const mockClient = {
    requestSSE: vi.fn(),
    get: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerContentTools(mockServer as any, mockClient);
  });

  describe("generate_content (tool index 0)", () => {
    it("calls requestSSE with correct URL and params, returns raw text", async () => {
      const generatedText = "Here is a great tweet about AI for your audience!";
      mockClient.requestSSE.mockResolvedValue(generatedText);

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({
        prompt: "Write about AI trends",
        tone: "professional",
        platforms: ["twitter"],
        char_limit: 280,
      });

      expect(mockClient.requestSSE).toHaveBeenCalledWith("/api/v1/ai/generate", {
        prompt: "Write about AI trends",
        tone: "professional",
        platforms: ["twitter"],
        char_limit: 280,
      });

      expect(result.content[0].text).toBe(generatedText);
    });

    it("returns raw SSE text directly without JSON stringification", async () => {
      const rawText = "Casual post about Monday mornings ☕";
      mockClient.requestSSE.mockResolvedValue(rawText);

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({
        prompt: "Monday motivation",
        tone: "casual",
        platforms: ["instagram", "twitter"],
      });

      expect(result.content[0].type).toBe("text");
      expect(result.content[0].text).toBe(rawText);
    });
  });

  describe("rewrite_content (tool index 1)", () => {
    it("calls requestSSE with correct URL and params, returns raw text", async () => {
      const rewrittenText = "A more concise version of your post.";
      mockClient.requestSSE.mockResolvedValue(rewrittenText);

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({
        content: "This is a long post that needs to be shortened for Twitter.",
        style: "shorter",
        platforms: ["twitter"],
        char_limit: 280,
      });

      expect(mockClient.requestSSE).toHaveBeenCalledWith("/api/v1/ai/rewrite", {
        content: "This is a long post that needs to be shortened for Twitter.",
        style: "shorter",
        platforms: ["twitter"],
        char_limit: 280,
      });

      expect(result.content[0].text).toBe(rewrittenText);
    });

    it("returns raw SSE text directly without JSON stringification", async () => {
      const rawText = "A more professional take on your original content.";
      mockClient.requestSSE.mockResolvedValue(rawText);

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({
        content: "hey check this out lol",
        style: "more_professional",
        platforms: ["linkedin"],
      });

      expect(result.content[0].type).toBe("text");
      expect(result.content[0].text).toBe(rawText);
    });
  });

  describe("get_best_times (tool index 2)", () => {
    it("calls client.get with correct URL and platform param, returns JSON result", async () => {
      const mockResult = { data: [{ day: "Monday", hour: 9, engagement_score: 0.87 }] };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[2][3];
      const result = await handler({ platform: "instagram" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/best-times", { platform: "instagram" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data[0].day).toBe("Monday");
      expect(parsed.data[0].hour).toBe(9);
    });

    it("calls client.get with no platform param when not provided", async () => {
      mockClient.get.mockResolvedValue({ data: [] });

      const handler = mockServer.tool.mock.calls[2][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/best-times", {});

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data).toEqual([]);
    });
  });
});
