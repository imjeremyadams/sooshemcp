import { z } from "zod";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerPostBulkTools(server: McpServer, client: SooshieClient) {
  const deletePostsSchema = {
    post_ids: z.array(z.string()).describe("Array of post IDs to delete (max 100)"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("delete_posts", "Bulk delete posts by their IDs. Returns which were deleted, skipped, or failed. Requires admin role.", deletePostsSchema, async ({ post_ids }: { post_ids: string[] }) => {
    const result = await client.post("/api/v1/posts/bulk-delete", { postIds: post_ids });
    return json(result);
  });

  server.tool("bulk_import_csv", "Import posts from a local CSV file. CSV must have a 'content' column and optionally a 'scheduled_for' column. Requires admin role.", {
    file_path: z.string().describe("Absolute path to the CSV file"),
    dry_run: z.boolean().optional().describe("Set true to validate without creating posts"),
  }, async ({ file_path, dry_run }: { file_path: string; dry_run?: boolean }) => {
    let buffer: Buffer;
    try {
      buffer = await readFile(file_path);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return json({ error: `Failed to read file: ${msg}` });
    }

    const blob = new Blob([new Uint8Array(buffer) as unknown as BlobPart], { type: "text/csv" });
    const formData = new FormData();
    formData.append("file", blob, basename(file_path));

    const path = dry_run ? "/api/v1/posts/bulk-import?dryRun=true" : "/api/v1/posts/bulk-import";
    const result = await client.uploadFile(path, formData);
    return json(result);
  });

  server.tool("bulk_reschedule_posts", "Reschedule multiple posts to a new date/time. Only draft or scheduled posts can be rescheduled. Requires admin role.", {
    post_ids: z.array(z.string()).describe("Array of post IDs to reschedule (max 100)"),
    scheduled_for: z.string().describe("New ISO 8601 datetime for all posts"),
  }, async ({ post_ids, scheduled_for }: { post_ids: string[]; scheduled_for: string }) => {
    const result = await client.post("/api/v1/posts/bulk-reschedule", { postIds: post_ids, scheduledFor: scheduled_for });
    return json(result);
  });
}
