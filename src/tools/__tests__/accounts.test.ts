import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerAccountTools } from "../accounts.js";

describe("accounts tools", () => {
  const mockClient = {
    get: vi.fn(),
    delete: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerAccountTools(mockServer as any, mockClient);
  });

  describe("list_accounts (tool index 0)", () => {
    it("calls client.get with correct URL and params, returns result", async () => {
      const mockResult = { data: [{ id: "acc_1", platform: "twitter", username: "testuser" }] };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({ limit: "10", cursor: "abc" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/accounts", { limit: "10", cursor: "abc" });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data[0].platform).toBe("twitter");
      expect(parsed.data[0].username).toBe("testuser");
    });

    it("calls client.get with no params when none provided", async () => {
      mockClient.get.mockResolvedValue({ data: [] });

      const handler = mockServer.tool.mock.calls[0][3];
      await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/accounts", {});
    });
  });

  describe("check_account_health (tool index 1)", () => {
    it("calls client.get with account_id in URL", async () => {
      const mockResult = { healthy: true, platform: "instagram" };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({ account_id: "acc_42" });

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/accounts/acc_42/health");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.healthy).toBe(true);
      expect(parsed.platform).toBe("instagram");
    });
  });

  describe("delete_account (tool index 2)", () => {
    it("calls client.delete with account_id in URL", async () => {
      const mockResult = { deleted: true };
      mockClient.delete.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[2][3];
      const result = await handler({ account_id: "acc_99" });

      expect(mockClient.delete).toHaveBeenCalledWith("/api/v1/accounts/acc_99");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.deleted).toBe(true);
    });
  });
});
