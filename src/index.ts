#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SooshieClient } from "./client.js";
import { registerPostTools } from "./tools/posts.js";
import { registerPostCommentTools } from "./tools/post-comments.js";
import { registerPostReviewTools } from "./tools/post-review.js";
import { registerPostBulkTools } from "./tools/post-bulk.js";
import { registerPostLogTools } from "./tools/post-logs.js";
import { registerAccountTools } from "./tools/accounts.js";
import { registerWorkspaceTools } from "./tools/workspaces.js";
import { registerContentTools } from "./tools/content.js";
import { registerMediaTools } from "./tools/media.js";
import { registerApiKeyTools } from "./tools/api-keys.js";

const apiKey = process.env.SOOSHIE_API_KEY;
const baseUrl = process.env.SOOSHIE_URL ?? "http://localhost:3000";

if (!apiKey) {
  console.error("SOOSHIE_API_KEY environment variable is required");
  process.exit(1);
}

const client = new SooshieClient({ apiKey, baseUrl });

const server = new McpServer({
  name: "sooshie",
  version: "0.3.0",
});

registerPostTools(server, client);
registerPostCommentTools(server, client);
registerPostReviewTools(server, client);
registerPostBulkTools(server, client);
registerPostLogTools(server, client);
registerAccountTools(server, client);
registerWorkspaceTools(server, client);
registerContentTools(server, client);
registerMediaTools(server, client);
registerApiKeyTools(server, client);

const transport = new StdioServerTransport();
await server.connect(transport);
