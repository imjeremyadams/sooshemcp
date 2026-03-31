import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerPostReviewTools(server: McpServer, client: SooshieClient) {
  server.tool("submit_post_for_review", "Submit a draft post for approval review. Post must be in 'draft' status.", {
    post_id: z.string().describe("The draft post ID to submit for review"),
  }, async ({ post_id }: { post_id: string }) => {
    const result = await client.post(`/api/v1/posts/${post_id}/submit-review`);
    return json(result);
  });

  const reviewPostSchema = {
    post_id: z.string().describe("The post ID to review"),
    action: z.enum(["approve", "request_changes"]).describe("Approve the post or request changes"),
    comment: z.string().optional().describe("Optional review comment (max 2000 chars)"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("review_post", "Approve or request changes on a post that's been submitted for review. Requires admin role.", reviewPostSchema, async ({ post_id, action, comment }: { post_id: string; action: string; comment?: string }) => {
    const result = await client.post(`/api/v1/posts/${post_id}/review`, { action, ...(comment ? { comment } : {}) });
    return json(result);
  });
}
