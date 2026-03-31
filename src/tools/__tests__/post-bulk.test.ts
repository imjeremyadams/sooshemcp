import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(),
}));

import { readFile } from "node:fs/promises";
import { registerPostBulkTools } from "../post-bulk.js";

const mockReadFile = vi.mocked(readFile);

describe("registerPostBulkTools", () => {
  let mockServer: { tool: ReturnType<typeof vi.fn> };
  const mockClient = {
    post: vi.fn(),
    uploadFile: vi.fn(),
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = { tool: vi.fn() };
    registerPostBulkTools(mockServer as any, mockClient);
  });

  describe("delete_posts (tool index 0)", () => {
    it("passes post_ids mapped to postIds", async () => {
      mockClient.post.mockResolvedValue({ data: { deleted: ["id1", "id2"] } });

      const handler = mockServer.tool.mock.calls[0][3];
      const result = await handler({ post_ids: ["id1", "id2"] });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts/bulk-delete", {
        postIds: ["id1", "id2"],
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.deleted).toEqual(["id1", "id2"]);
    });
  });

  describe("bulk_import_csv (tool index 1)", () => {
    it("reads CSV file and sends as FormData to uploadFile", async () => {
      const fakeBuffer = Buffer.from("content,scheduled_for\nHello world,2026-03-10T10:00:00Z");
      mockReadFile.mockResolvedValue(fakeBuffer);
      mockClient.uploadFile.mockResolvedValue({ data: { imported: 1 } });

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({ file_path: "/tmp/posts.csv" });

      expect(mockReadFile).toHaveBeenCalledWith("/tmp/posts.csv");
      expect(mockClient.uploadFile).toHaveBeenCalledWith(
        "/api/v1/posts/bulk-import",
        expect.any(FormData)
      );

      const formData: FormData = mockClient.uploadFile.mock.calls[0][1];
      const file = formData.get("file") as File;
      expect(file).toBeInstanceOf(Blob);
      expect(file.type).toBe("text/csv");
      expect(file.name).toBe("posts.csv");

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.imported).toBe(1);
    });

    it("uses dryRun=true query param when dry_run is true", async () => {
      const fakeBuffer = Buffer.from("content\nTest post");
      mockReadFile.mockResolvedValue(fakeBuffer);
      mockClient.uploadFile.mockResolvedValue({ data: { valid: true, errors: [] } });

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({ file_path: "/tmp/posts.csv", dry_run: true });

      expect(mockClient.uploadFile).toHaveBeenCalledWith(
        "/api/v1/posts/bulk-import?dryRun=true",
        expect.any(FormData)
      );

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.valid).toBe(true);
    });

    it("returns error message when file cannot be read", async () => {
      mockReadFile.mockRejectedValue(new Error("ENOENT: no such file or directory"));

      const handler = mockServer.tool.mock.calls[1][3];
      const result = await handler({ file_path: "/missing/posts.csv" });

      expect(mockReadFile).toHaveBeenCalledWith("/missing/posts.csv");
      expect(mockClient.uploadFile).not.toHaveBeenCalled();

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toContain("Failed to read file");
      expect(parsed.error).toContain("ENOENT");
    });
  });

  describe("bulk_reschedule_posts (tool index 2)", () => {
    it("maps post_ids to postIds and scheduled_for to scheduledFor", async () => {
      mockClient.post.mockResolvedValue({ data: { rescheduled: ["id1", "id2"] } });

      const handler = mockServer.tool.mock.calls[2][3];
      const result = await handler({
        post_ids: ["id1", "id2"],
        scheduled_for: "2026-04-01T09:00:00Z",
      });

      expect(mockClient.post).toHaveBeenCalledWith("/api/v1/posts/bulk-reschedule", {
        postIds: ["id1", "id2"],
        scheduledFor: "2026-04-01T09:00:00Z",
      });

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.data.rescheduled).toEqual(["id1", "id2"]);
    });
  });
});
