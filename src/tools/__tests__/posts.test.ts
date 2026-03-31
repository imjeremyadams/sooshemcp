import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerPostTools } from "../posts.js";

type Handler = (args: Record<string, unknown>) => Promise<{
  content: { type: "text"; text: string }[];
}>;

describe("registerPostTools", () => {
  const mockClient = {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerPostTools(mockServer as any, mockClient);
  });

  // ── tool index 0: list_posts ────────────────────────────────────────────────

  describe("list_posts (index 0)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[0][3];
    });

    it("calls client.get with the correct endpoint and params", async () => {
      const fakeResponse = {
        data: [{ id: "post_1", content: "Hello world" }],
        pagination: { next_cursor: null, limit: 20 },
      };
      mockClient.get.mockResolvedValue(fakeResponse);

      const result = await handler({ status: "published", limit: "10" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts", {
        status: "published",
        limit: "10",
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data[0].id).toBe("post_1");
      expect(parsed.pagination.next_cursor).toBeNull();
    });

    it("calls client.get with no params when none provided", async () => {
      mockClient.get.mockResolvedValue({ data: [] });

      await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts", {});
    });

    it("returns JSON-serialised result from client.get", async () => {
      const fakeResponse = { data: [{ id: "post_2" }] };
      mockClient.get.mockResolvedValue(fakeResponse);

      const result = await handler({});

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });

  // ── tool index 1: get_post ──────────────────────────────────────────────────

  describe("get_post (index 1)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[1][3];
    });

    it("calls client.get with post_id interpolated into URL", async () => {
      const fakePost = { data: { id: "post_abc", content: "Test post" } };
      mockClient.get.mockResolvedValue(fakePost);

      const result = await handler({ post_id: "post_abc" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts/post_abc");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.id).toBe("post_abc");
    });

    it("returns JSON result from client.get", async () => {
      const fakeResponse = { data: { id: "post_xyz", status: "draft" } };
      mockClient.get.mockResolvedValue(fakeResponse);

      const result = await handler({ post_id: "post_xyz" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });

  // ── tool index 2: create_post ───────────────────────────────────────────────

  describe("create_post (index 2)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[2][3];
    });

    it("calls client.post with the correct endpoint and body", async () => {
      const fakeResponse = { data: { id: "post_new", status: "draft" } };
      mockClient.post.mockResolvedValue(fakeResponse);

      const body = {
        content: "My new post",
        targets: ["acct_1", "acct_2"],
        publish_now: false,
      };

      const result = await handler(body);

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts", body);

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.id).toBe("post_new");
    });

    it("passes scheduled_for and media_urls when provided", async () => {
      mockClient.post.mockResolvedValue({ data: { id: "post_sched" } });

      const body = {
        content: "Scheduled post",
        scheduled_for: "2026-03-10T12:00:00Z",
        media_urls: ["https://cdn.example.com/img.png"],
      };

      await handler(body);

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts", body);
    });

    it("returns JSON result from client.post", async () => {
      const fakeResponse = { data: { id: "post_1", status: "scheduled" } };
      mockClient.post.mockResolvedValue(fakeResponse);

      const result = await handler({ content: "Hello" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });

  // ── tool index 3: update_post ───────────────────────────────────────────────

  describe("update_post (index 3)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[3][3];
    });

    it("separates post_id from body and calls client.patch with correct URL", async () => {
      const fakeResponse = { data: { id: "post_upd", content: "Updated text" } };
      mockClient.patch.mockResolvedValue(fakeResponse);

      const result = await handler({
        post_id: "post_upd",
        content: "Updated text",
        targets: ["acct_3"],
      });

      expect(mockClient.patch).toHaveBeenCalledWith("/api/v1/posts/post_upd", {
        content: "Updated text",
        targets: ["acct_3"],
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.id).toBe("post_upd");
    });

    it("does not include post_id in the request body", async () => {
      mockClient.patch.mockResolvedValue({ data: {} });

      await handler({ post_id: "post_123", content: "New content" });

      const [, body] = mockClient.patch.mock.calls[0];
      expect(body).not.toHaveProperty("post_id");
    });

    it("passes platform_overrides and media_urls when provided", async () => {
      mockClient.patch.mockResolvedValue({ data: { id: "post_po" } });

      await handler({
        post_id: "post_po",
        media_urls: ["https://cdn.example.com/new.jpg"],
        platform_overrides: { twitter: { content: "Short tweet" } },
      });

      expect(mockClient.patch).toHaveBeenCalledWith("/api/v1/posts/post_po", {
        media_urls: ["https://cdn.example.com/new.jpg"],
        platform_overrides: { twitter: { content: "Short tweet" } },
      });
    });

    it("returns JSON result from client.patch", async () => {
      const fakeResponse = { data: { id: "post_r", status: "draft" } };
      mockClient.patch.mockResolvedValue(fakeResponse);

      const result = await handler({ post_id: "post_r", content: "x" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });

  // ── tool index 4: schedule_post ─────────────────────────────────────────────

  describe("schedule_post (index 4)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[4][3];
    });

    it("calls client.patch with post_id in URL and scheduled_for in body", async () => {
      const fakeResponse = { data: { id: "post_sched", status: "scheduled" } };
      mockClient.patch.mockResolvedValue(fakeResponse);

      const result = await handler({
        post_id: "post_sched",
        scheduled_for: "2026-03-15T09:00:00Z",
      });

      expect(mockClient.patch).toHaveBeenCalledWith("/api/v1/posts/post_sched", {
        scheduled_for: "2026-03-15T09:00:00Z",
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.id).toBe("post_sched");
    });

    it("returns JSON result from client.patch", async () => {
      const fakeResponse = { data: { id: "post_s2", status: "scheduled" } };
      mockClient.patch.mockResolvedValue(fakeResponse);

      const result = await handler({
        post_id: "post_s2",
        scheduled_for: "2026-04-01T08:00:00Z",
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });

  // ── tool index 5: publish_post ──────────────────────────────────────────────

  describe("publish_post (index 5)", () => {
    let handler: Handler;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[5][3];
    });

    it("calls client.post with the publish URL for the given post_id", async () => {
      const fakeResponse = { data: { id: "post_pub", status: "publishing" } };
      mockClient.post.mockResolvedValue(fakeResponse);

      const result = await handler({ post_id: "post_pub" });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts/post_pub/publish");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.id).toBe("post_pub");
    });

    it("returns JSON result from client.post", async () => {
      const fakeResponse = { data: { id: "post_p2", status: "published" } };
      mockClient.post.mockResolvedValue(fakeResponse);

      const result = await handler({ post_id: "post_p2" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(fakeResponse);
    });
  });
});
