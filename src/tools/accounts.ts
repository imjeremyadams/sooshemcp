import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerAccountTools(server: McpServer, client: SooshieClient) {
  server.tool(
    "list_accounts",
    "List connected social media accounts in the current workspace. Returns platform, username, status, and connection details.",
    {
      limit: z.string().optional().describe("Number of accounts to return (max 100)"),
      cursor: z.string().optional().describe("Pagination cursor"),
    },
    async (params) => {
      const result = await client.get("/api/v1/accounts", params as Record<string, string>);
      return json(result);
    }
  );

  server.tool(
    "check_account_health",
    "Check whether a social media account's API connection is healthy and working.",
    {
      account_id: z.string().describe("The social account ID to check"),
    },
    async ({ account_id }) => {
      const result = await client.get(`/api/v1/accounts/${account_id}/health`);
      return json(result);
    }
  );

  server.tool(
    "delete_account",
    "Disconnect and remove a social media account from the workspace. Requires admin role.",
    {
      account_id: z.string().describe("The social account ID to delete"),
    },
    async ({ account_id }) => {
      const result = await client.delete(`/api/v1/accounts/${account_id}`);
      return json(result);
    }
  );
}
