import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerPostTools(server: McpServer, client: SooshieClient) {
  const listPostsSchema = {
    status: z.string().optional().describe("Filter by status: draft, scheduled, publishing, published, failed, in_review"),
    limit: z.string().optional().describe("Number of posts to return (max 100)"),
    cursor: z.string().optional().describe("Pagination cursor from previous response"),
    from: z.string().optional().describe("Filter posts after this ISO 8601 date"),
    to: z.string().optional().describe("Filter posts before this ISO 8601 date"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("list_posts", "List posts with optional filters for status, date range, and pagination. Returns post content, targets, and scheduling info.", listPostsSchema, async (params: Record<string, string>) => {
    const result = await client.get("/api/v1/posts", params);
    return json(result);
  });

  server.tool("get_post", "Get full details of a single post including content, targets, status, and scheduling info.", {
    post_id: z.string().describe("The post ID to retrieve"),
  }, async ({ post_id }: { post_id: string }) => {
    const result = await client.get(`/api/v1/posts/${post_id}`);
    return json(result);
  });

  const createPostSchema = {
    content: z.string().optional().describe("Post content text (max 10000 chars)"),
    targets: z.array(z.string()).optional().describe("Array of social account IDs to post to"),
    scheduled_for: z.string().optional().describe("ISO 8601 datetime to schedule the post"),
    publish_now: z.boolean().optional().describe("Set true to publish immediately"),
    media_urls: z.array(z.string()).optional().describe("Array of media URLs to attach"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("create_post", "Create a new post targeting specific social platforms. Can be saved as draft, scheduled for later, or published immediately.", createPostSchema, async (params: Record<string, unknown>) => {
    const result = await client.post("/api/v1/posts", params);
    return json(result);
  });

  const updatePostSchema = {
    post_id: z.string().describe("The post ID to update"),
    content: z.string().optional().describe("New post content text (max 10000 chars)"),
    media_urls: z.array(z.string()).optional().describe("New array of media URLs"),
    targets: z.array(z.string()).optional().describe("New array of social account IDs"),
    scheduled_for: z.string().optional().describe("New ISO 8601 datetime, or empty string to clear"),
    platform_overrides: z.record(z.unknown()).optional().describe("Platform-specific content overrides"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("update_post", "Update an existing draft or scheduled post. Can change content, media, targets, or schedule.", updatePostSchema, async ({ post_id, ...body }: { post_id: string } & Record<string, unknown>) => {
    const result = await client.patch(`/api/v1/posts/${post_id}`, body);
    return json(result);
  });

  const schedulePostSchema = {
    post_id: z.string().describe("The post ID to schedule"),
    scheduled_for: z.string().describe("ISO 8601 datetime to schedule the post for"),
  };

  server.tool("schedule_post", "Schedule an existing draft post for a specific date and time.", schedulePostSchema, async ({ post_id, scheduled_for }: { post_id: string; scheduled_for: string }) => {
    const result = await client.patch(`/api/v1/posts/${post_id}`, { scheduled_for });
    return json(result);
  });

  server.tool("publish_post", "Publish a post immediately to all its targeted social platforms.", { post_id: z.string().describe("The post ID to publish immediately") }, async ({ post_id }: { post_id: string }) => {
    const result = await client.post(`/api/v1/posts/${post_id}/publish`);
    return json(result);
  });
}
