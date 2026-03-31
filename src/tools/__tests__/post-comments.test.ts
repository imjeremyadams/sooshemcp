import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerPostCommentTools } from "../post-comments.js";

describe("post comment tools", () => {
  const mockClient = {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerPostCommentTools(mockServer as any, mockClient);
  });

  describe("get_post_comments (index 0)", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[0][3];
    });

    it("calls GET with correct URL and returns comments", async () => {
      const mockResponse = {
        data: {
          comments: [
            { id: "c1", content: "Great post!", author: "Alice" },
            { id: "c2", content: "Thanks for sharing", author: "Bob" },
          ],
        },
      };
      mockClient.get.mockResolvedValue(mockResponse);

      const result = await handler({ post_id: "post-abc" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts/post-abc/comments");
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.comments).toHaveLength(2);
      expect(parsed.data.comments[0].id).toBe("c1");
      expect(parsed.data.comments[1].content).toBe("Thanks for sharing");
    });

    it("returns empty list when no comments exist", async () => {
      mockClient.get.mockResolvedValue({ data: { comments: [] } });

      const result = await handler({ post_id: "post-empty" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/posts/post-empty/comments");
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.comments).toHaveLength(0);
    });
  });

  describe("add_post_comment (index 1)", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[1][3];
    });

    it("calls POST with post_id in URL and content in body", async () => {
      const mockResponse = {
        data: {
          comment: { id: "c3", content: "Awesome!", author: "Carol" },
        },
      };
      mockClient.post.mockResolvedValue(mockResponse);

      const result = await handler({ post_id: "post-xyz", content: "Awesome!" });

      expect(mockClient.post).toHaveBeenCalledWith(
        "/api/v1/posts/post-xyz/comments",
        { content: "Awesome!" }
      );
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.comment.id).toBe("c3");
      expect(parsed.data.comment.content).toBe("Awesome!");
    });

    it("includes content in request body and post_id in URL path", async () => {
      mockClient.post.mockResolvedValue({ data: { comment: { id: "c4", content: "Hello" } } });

      await handler({ post_id: "post-123", content: "Hello" });

      const [url, body] = mockClient.post.mock.calls[0];
      expect(url).toBe("/api/v1/posts/post-123/comments");
      expect(body).toEqual({ content: "Hello" });
    });
  });

  describe("delete_post_comment (index 2)", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[2][3];
    });

    it("calls DELETE with post_id and comment_id in URL", async () => {
      const mockResponse = { data: { deleted: true } };
      mockClient.delete.mockResolvedValue(mockResponse);

      const result = await handler({ post_id: "post-abc", comment_id: "comment-99" });

      expect(mockClient.delete).toHaveBeenCalledWith(
        "/api/v1/posts/post-abc/comments/comment-99"
      );
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.deleted).toBe(true);
    });

    it("constructs URL with both post_id and comment_id correctly", async () => {
      mockClient.delete.mockResolvedValue({ data: { deleted: true } });

      await handler({ post_id: "post-111", comment_id: "comment-222" });

      const [url] = mockClient.delete.mock.calls[0];
      expect(url).toBe("/api/v1/posts/post-111/comments/comment-222");
    });
  });
});
