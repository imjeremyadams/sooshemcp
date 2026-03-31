import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(),
}));

import { readFile } from "node:fs/promises";
import { registerMediaTools } from "../media.js";

const mockReadFile = vi.mocked(readFile);

describe("upload_media tool", () => {
  let handler: (args: Record<string, unknown>) => Promise<{
    content: { type: "text"; text: string }[];
  }>;
  const mockClient = {
    uploadFile: vi.fn(),
    delete: vi.fn(),
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    const mockServer = {
      tool: vi.fn(),
    } as any;
    registerMediaTools(mockServer, mockClient);
    handler = mockServer.tool.mock.calls[0][3];
  });

  // --- file_path mode ---

  it("reads file from disk and calls uploadFile with correct FormData", async () => {
    const fakeData = Buffer.from("fake-image-data");
    mockReadFile.mockResolvedValue(fakeData);
    mockClient.uploadFile.mockResolvedValue({
      data: { url: "https://cdn.example.com/img.png", path: "ws/123.png" },
    });

    const result = await handler({ file_path: "/photos/sunset.png" });

    expect(mockReadFile).toHaveBeenCalledWith("/photos/sunset.png");
    expect(mockClient.uploadFile).toHaveBeenCalledWith(
      "/api/v1/media/upload",
      expect.any(FormData)
    );

    const formData: FormData = mockClient.uploadFile.mock.calls[0][1];
    const file = formData.get("file") as File;
    expect(file).toBeInstanceOf(Blob);
    expect(file.type).toBe("image/png");
    expect(file.name).toBe("sunset.png");

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.data.url).toBe("https://cdn.example.com/img.png");
  });

  it("returns error for unsupported file extension", async () => {
    const result = await handler({ file_path: "/docs/readme.txt" });

    expect(mockReadFile).not.toHaveBeenCalled();
    expect(mockClient.uploadFile).not.toHaveBeenCalled();

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Unsupported file type: .txt");
  });

  it("returns error when file cannot be read", async () => {
    mockReadFile.mockRejectedValue(new Error("ENOENT: no such file or directory"));

    const result = await handler({ file_path: "/missing/photo.png" });

    expect(mockReadFile).toHaveBeenCalledWith("/missing/photo.png");
    expect(mockClient.uploadFile).not.toHaveBeenCalled();

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Failed to read file");
    expect(parsed.error).toContain("ENOENT");
  });

  it("propagates API errors from uploadFile (file_path mode)", async () => {
    mockReadFile.mockResolvedValue(Buffer.from("video-data"));
    mockClient.uploadFile.mockRejectedValue(new Error("413 Payload Too Large"));

    await expect(handler({ file_path: "/videos/clip.mp4" })).rejects.toThrow(
      "413 Payload Too Large"
    );
  });

  // --- file_data (base64) mode ---

  it("uploads base64-encoded data with mime_type", async () => {
    const imageBytes = Buffer.from("fake-png-data");
    const base64 = imageBytes.toString("base64");
    mockClient.uploadFile.mockResolvedValue({
      data: { url: "https://cdn.example.com/upload.png", path: "ws/456.png" },
    });

    const result = await handler({ file_data: base64, mime_type: "image/png" });

    expect(mockReadFile).not.toHaveBeenCalled();
    expect(mockClient.uploadFile).toHaveBeenCalledWith(
      "/api/v1/media/upload",
      expect.any(FormData)
    );

    const formData: FormData = mockClient.uploadFile.mock.calls[0][1];
    const file = formData.get("file") as File;
    expect(file.type).toBe("image/png");
    expect(file.name).toBe("upload.png");

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.data.url).toBe("https://cdn.example.com/upload.png");
  });

  it("uses custom file_name when provided with file_data", async () => {
    const base64 = Buffer.from("data").toString("base64");
    mockClient.uploadFile.mockResolvedValue({ data: { url: "https://x.com/a.jpg" } });

    await handler({ file_data: base64, mime_type: "image/jpeg", file_name: "my-photo.jpg" });

    const formData: FormData = mockClient.uploadFile.mock.calls[0][1];
    const file = formData.get("file") as File;
    expect(file.name).toBe("my-photo.jpg");
  });

  it("returns error when file_data provided without mime_type", async () => {
    const result = await handler({ file_data: "abc123" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("mime_type is required");
  });

  it("returns error for unsupported mime_type", async () => {
    const result = await handler({ file_data: "abc", mime_type: "application/pdf" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Unsupported MIME type: application/pdf");
  });

  it("returns error for invalid base64 data", async () => {
    const result = await handler({ file_data: "not!valid!base64!!!", mime_type: "image/png" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Invalid base64");
  });

  // --- source_url mode ---

  it("fetches image from URL and uploads it", async () => {
    const fakeBytes = new Uint8Array([137, 80, 78, 71]); // PNG magic bytes
    const mockResponse = {
      ok: true,
      headers: new Headers({ "content-type": "image/png" }),
      arrayBuffer: () => Promise.resolve(fakeBytes.buffer),
    } as Response;
    vi.spyOn(globalThis, "fetch").mockResolvedValue(mockResponse);
    mockClient.uploadFile.mockResolvedValue({
      data: { url: "https://cdn.example.com/fetched.png", path: "ws/789.png" },
    });

    const result = await handler({ source_url: "https://example.com/photo.png" });

    expect(globalThis.fetch).toHaveBeenCalledWith("https://example.com/photo.png");
    expect(mockClient.uploadFile).toHaveBeenCalledWith(
      "/api/v1/media/upload",
      expect.any(FormData)
    );

    const formData: FormData = mockClient.uploadFile.mock.calls[0][1];
    const file = formData.get("file") as File;
    expect(file.type).toBe("image/png");
    expect(file.name).toBe("photo.png");

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.data.url).toBe("https://cdn.example.com/fetched.png");

    vi.restoreAllMocks();
  });

  it("returns error when URL fetch fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));

    const result = await handler({ source_url: "https://bad.example.com/img.png" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Failed to fetch URL");

    vi.restoreAllMocks();
  });

  it("returns error when URL returns non-OK status", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
    } as Response);

    const result = await handler({ source_url: "https://example.com/missing.png" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("HTTP 404");

    vi.restoreAllMocks();
  });

  it("returns error when URL content type is unsupported", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      headers: new Headers({ "content-type": "application/pdf" }),
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    } as Response);

    const result = await handler({ source_url: "https://example.com/doc.pdf" });

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Unsupported MIME type");

    vi.restoreAllMocks();
  });

  // --- validation ---

  it("returns error when no input provided", async () => {
    const result = await handler({});

    expect(mockClient.uploadFile).not.toHaveBeenCalled();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toContain("Provide one of");
  });
});

describe("delete_media tool", () => {
  let handler: (args: Record<string, unknown>) => Promise<{
    content: { type: "text"; text: string }[];
  }>;
  const mockClient = {
    uploadFile: vi.fn(),
    delete: vi.fn(),
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    const mockServer = {
      tool: vi.fn(),
    } as any;
    registerMediaTools(mockServer, mockClient);
    handler = mockServer.tool.mock.calls[1][3];
  });

  it("calls client.delete with the media URL", async () => {
    mockClient.delete.mockResolvedValue({ data: { deleted: true } });

    const result = await handler({ url: "https://cdn.example.com/media/img.png" });

    expect(mockClient.delete).toHaveBeenCalledWith("/api/v1/media", {
      url: "https://cdn.example.com/media/img.png",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.data.deleted).toBe(true);
  });
});
