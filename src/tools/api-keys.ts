import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerApiKeyTools(server: McpServer, client: SooshieClient) {
  server.tool(
    "list_api_keys",
    "List all API keys for the workspace. Returns key prefix (not full key), name, scopes, and creation date.",
    {},
    async () => {
      const result = await client.get("/api/v1/api-keys");
      return json(result);
    }
  );

  server.tool(
    "revoke_api_key",
    "Revoke an API key so it can no longer be used. Requires owner role.",
    {
      key_id: z.string().describe("The API key ID to revoke"),
    },
    async ({ key_id }: { key_id: string }) => {
      const result = await client.delete(`/api/v1/api-keys/${key_id}`);
      return json(result);
    }
  );
}
