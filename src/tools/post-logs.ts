import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerPostLogTools(server: McpServer, client: SooshieClient) {
  server.tool("get_post_logs", "Get the activity log for a post. Shows events like created, published, failed, approved, etc.", {
    post_id: z.string().describe("The post ID to get logs for"),
  }, async ({ post_id }: { post_id: string }) => {
    const result = await client.get(`/api/v1/posts/${post_id}/logs`);
    return json(result);
  });

  server.tool("get_failed_post_count", "Get the count of posts that failed to publish.", {}, async () => {
    const result = await client.get("/api/v1/posts/failed/count");
    return json(result);
  });
}
