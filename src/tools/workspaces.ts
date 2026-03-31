import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerWorkspaceTools(server: McpServer, client: SooshieClient) {
  server.tool(
    "list_workspaces",
    "List all workspaces the authenticated user is a member of. Returns workspace name, plan, role, and which is currently active.",
    {},
    async () => {
      const result = await client.get("/api/v1/workspace/list");
      return json(result);
    }
  );

  server.tool(
    "get_workspace",
    "Get details of the current active workspace including name, plan, and configuration.",
    {},
    async () => {
      const result = await client.get("/api/v1/workspace");
      return json(result);
    }
  );

  server.tool(
    "update_workspace",
    "Update workspace settings. Requires admin role.",
    {
      name: z.string().optional().describe("New workspace name (max 100 chars)"),
      approval_required: z.boolean().optional().describe("Whether posts require approval before publishing"),
    },
    async (params: { name?: string; approval_required?: boolean }) => {
      const result = await client.patch("/api/v1/workspace", params);
      return json(result);
    }
  );

  server.tool(
    "get_workspace_members",
    "List all members of the current workspace with their roles and contact info.",
    {},
    async () => {
      const result = await client.get("/api/v1/workspace/members");
      return json(result);
    }
  );

  const inviteMemberSchema = {
    email: z.string().describe("Email address of the person to invite"),
    role: z.enum(["admin", "member"]).describe("Role to assign: admin or member"),
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("invite_member", "Invite a new member to the workspace by email. Requires admin role.", inviteMemberSchema, async ({ email, role }: { email: string; role: string }) => {
    const result = await client.post("/api/v1/workspace/members/invite", { email, role });
    return json(result);
  });
}
