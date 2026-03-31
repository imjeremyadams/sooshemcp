import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

export function registerContentTools(server: McpServer, client: SooshieClient) {
  const generateContentSchema = {
    prompt: z.string().describe("What to write about (1-500 chars)"),
    tone: z.enum(["professional", "casual", "witty", "persuasive", "informative"]).describe("Writing tone"),
    platforms: z.array(z.string()).describe("Target platforms (e.g. twitter, instagram, linkedin)"),
    char_limit: z.number().optional().describe("Maximum character count"),
  };

  const generateContentHandler = async (params: Record<string, unknown>) => {
    const text = await client.requestSSE("/api/v1/ai/generate", params);
    return { content: [{ type: "text" as const, text }] };
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("generate_content", "AI-generate social media post content. Provide a prompt, tone, and target platforms. Returns the generated text. Requires Pro or Business plan.", generateContentSchema, generateContentHandler);

  const rewriteContentSchema = {
    content: z.string().describe("The existing content to rewrite (max 10000 chars)"),
    style: z.enum(["shorter", "longer", "more_professional", "more_casual", "more_engaging"]).describe("Rewriting style"),
    platforms: z.array(z.string()).describe("Target platforms (e.g. twitter, instagram, linkedin)"),
    char_limit: z.number().optional().describe("Maximum character count"),
  };

  const rewriteContentHandler = async (params: Record<string, unknown>) => {
    const text = await client.requestSSE("/api/v1/ai/rewrite", params);
    return { content: [{ type: "text" as const, text }] };
  };

  // @ts-expect-error - MCP SDK type inference too deep with zod schemas
  server.tool("rewrite_content", "AI-rewrite existing content in a different style. Returns the rewritten text. Requires Pro or Business plan.", rewriteContentSchema, rewriteContentHandler);

  server.tool(
    "get_best_times",
    "Get optimal posting times for a platform based on audience engagement data.",
    { platform: z.string().optional().describe("Filter by platform") },
    async (params: { platform?: string }) => {
      const result = await client.get("/api/v1/best-times", params as Record<string, string>);
      return json(result);
    }
  );
}
