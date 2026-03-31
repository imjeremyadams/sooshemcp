import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerPostReviewTools } from "../post-review.js";

describe("post-review tools", () => {
  const mockClient = {
    post: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = {
      tool: vi.fn(),
    } as any;
    registerPostReviewTools(mockServer as any, mockClient);
  });

  describe("submit_post_for_review tool", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[0][3];
    });

    it("calls POST with correct URL", async () => {
      mockClient.post.mockResolvedValue({ data: { status: "pending_review" } });

      const result = await handler({ post_id: "post-123" });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts/post-123/submit-review");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.status).toBe("pending_review");
    });
  });

  describe("review_post tool", () => {
    let handler: (args: Record<string, unknown>) => Promise<{
      content: { type: "text"; text: string }[];
    }>;

    beforeEach(() => {
      handler = mockServer.tool.mock.calls[1][3];
    });

    it("calls POST with { action: 'approve' } when no comment provided", async () => {
      mockClient.post.mockResolvedValue({ data: { status: "approved" } });

      const result = await handler({ post_id: "post-456", action: "approve" });

      expect(mockClient.post).toHaveBeenCalledWith(
        "/api/v1/posts/post-456/review",
        { action: "approve" }
      );

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.status).toBe("approved");
    });

    it("calls POST with { action: 'request_changes', comment: 'needs work' } when comment provided", async () => {
      mockClient.post.mockResolvedValue({ data: { status: "changes_requested" } });

      const result = await handler({
        post_id: "post-789",
        action: "request_changes",
        comment: "needs work",
      });

      expect(mockClient.post).toHaveBeenCalledWith(
        "/api/v1/posts/post-789/review",
        { action: "request_changes", comment: "needs work" }
      );

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.status).toBe("changes_requested");
    });
  });
});
