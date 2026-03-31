import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerApiKeyTools } from "../api-keys.js";

describe("api-key tools", () => {
  const mockClient = {
    get: vi.fn(),
    delete: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerApiKeyTools(mockServer as any, mockClient);
  });

  describe("list_api_keys (tool index 0)", () => {
    it("calls client.get with correct URL and no params, returns keys list", async () => {
      const mockResult = {
        data: [
          { id: "key_1", prefix: "sk_live_abc", name: "Production Key", scopes: ["posts:write"] },
          { id: "key_2", prefix: "sk_live_xyz", name: "Read-only Key", scopes: ["posts:read"] },
        ],
      };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/api-keys");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data).toHaveLength(2);
      expect(parsed.data[0].prefix).toBe("sk_live_abc");
      expect(parsed.data[1].name).toBe("Read-only Key");
    });

    it("returns empty list when no keys exist", async () => {
      mockClient.get.mockResolvedValue({ data: [] });

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/api-keys");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data).toEqual([]);
    });
  });

  describe("revoke_api_key (tool index 1)", () => {
    it("calls client.delete with key_id in URL, returns result", async () => {
      const mockResult = { revoked: true };
      mockClient.delete.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({ key_id: "key_55" });

      expect(mockClient.delete).toHaveBeenCalledWith("/api/v1/api-keys/key_55");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.revoked).toBe(true);
    });

    it("uses the provided key_id in the URL path", async () => {
      mockClient.delete.mockResolvedValue({ revoked: true });

      const handler = mockServer.tool.mock.calls[1][3];
      await handler({ key_id: "key_abc123" });

      expect(mockClient.delete).toHaveBeenCalledWith("/api/v1/api-keys/key_abc123");
      expect(mockClient.delete).not.toHaveBeenCalledWith("/api/v1/api-keys/key_55");
    });
  });
});
