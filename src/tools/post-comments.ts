import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerPostCommentTools(server: McpServer, client: SooshieClient) {
  server.tool("get_post_comments", "Get all comments on a post, with author details.", {
    post_id: z.string().describe("The post ID to get comments for"),
  }, async ({ post_id }: { post_id: string }) => {
    const result = await client.get(`/api/v1/posts/${post_id}/comments`);
    return json(result);
  });

  server.tool("add_post_comment", "Add a comment to a post. Supports @mentions by email (e.g. @user@example.com).", {
    post_id: z.string().describe("The post ID to comment on"),
    content: z.string().describe("Comment text (max 5000 chars). Use @email for mentions."),
  }, async ({ post_id, content }: { post_id: string; content: string }) => {
    const result = await client.post(`/api/v1/posts/${post_id}/comments`, { content });
    return json(result);
  });

  server.tool("delete_post_comment", "Delete a comment from a post. Only the comment author or workspace admin/owner can delete.", {
    post_id: z.string().describe("The post ID the comment belongs to"),
    comment_id: z.string().describe("The comment ID to delete"),
  }, async ({ post_id, comment_id }: { post_id: string; comment_id: string }) => {
    const result = await client.delete(`/api/v1/posts/${post_id}/comments/${comment_id}`);
    return json(result);
  });
}
