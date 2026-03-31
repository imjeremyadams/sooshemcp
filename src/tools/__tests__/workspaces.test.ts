import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerWorkspaceTools } from "../workspaces.js";

describe("workspace tools", () => {
  const mockClient = {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  } as any;

  let mockServer: { tool: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() } as any;
    registerWorkspaceTools(mockServer as any, mockClient);
  });

  describe("list_workspaces (tool index 0)", () => {
    it("calls client.get with correct URL and no params, returns result", async () => {
      const mockResult = { data: [{ id: "ws_1", name: "My Workspace", plan: "pro" }] };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/workspace/list");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data[0].name).toBe("My Workspace");
      expect(parsed.data[0].plan).toBe("pro");
    });
  });

  describe("get_workspace (tool index 1)", () => {
    it("calls client.get with correct URL and no params, returns result", async () => {
      const mockResult = { id: "ws_1", name: "Acme Corp", plan: "business" };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/workspace");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.name).toBe("Acme Corp");
      expect(parsed.plan).toBe("business");
    });
  });

  describe("update_workspace (tool index 2)", () => {
    it("calls client.patch with correct URL and params, returns result", async () => {
      const mockResult = { id: "ws_1", name: "New Name", approval_required: true };
      mockClient.patch.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[2][3];
      const result = await handler({ name: "New Name", approval_required: true });

      expect(mockClient.patch).toHaveBeenCalledWith("/api/v1/workspace", {
        name: "New Name",
        approval_required: true,
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.name).toBe("New Name");
      expect(parsed.approval_required).toBe(true);
    });

    it("calls client.patch with partial params", async () => {
      mockClient.patch.mockResolvedValue({ id: "ws_1", name: "Partial Update" });

      const handler = mockServer.tool.mock.calls[2][3];
      await handler({ name: "Partial Update" });

      expect(mockClient.patch).toHaveBeenCalledWith("/api/v1/workspace", { name: "Partial Update" });
    });
  });

  describe("get_workspace_members (tool index 3)", () => {
    it("calls client.get with correct URL and no params, returns result", async () => {
      const mockResult = { data: [{ id: "user_1", email: "alice@example.com", role: "admin" }] };
      mockClient.get.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[3][3];
      const result = await handler({});

      expect(mockClient.get).toHaveBeenCalledWith("/api/v1/workspace/members");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data[0].email).toBe("alice@example.com");
      expect(parsed.data[0].role).toBe("admin");
    });
  });

  describe("invite_member (tool index 4)", () => {
    it("calls client.post with correct URL and email/role params, returns result", async () => {
      const mockResult = { invited: true, email: "bob@example.com", role: "member" };
      mockClient.post.mockResolvedValue(mockResult);

      const handler = mockServer.tool.mock.calls[4][3];
      const result = await handler({ email: "bob@example.com", role: "member" });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/workspace/members/invite", {
        email: "bob@example.com",
        role: "member",
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.invited).toBe(true);
      expect(parsed.email).toBe("bob@example.com");
    });

    it("calls client.post with admin role", async () => {
      mockClient.post.mockResolvedValue({ invited: true, role: "admin" });

      const handler = mockServer.tool.mock.calls[4][3];
      await handler({ email: "admin@example.com", role: "admin" });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/workspace/members/invite", {
        email: "admin@example.com",
        role: "admin",
      });
    });
  });
});
