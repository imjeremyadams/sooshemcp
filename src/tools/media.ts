import { z } from "zod";
import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SooshieClient } from "../client.js";
import { json } from "./utils.js";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export function registerMediaTools(server: McpServer, client: SooshieClient) {
  server.tool(
    "upload_media",
    "Upload an image or video to Sooshie for use in posts. Provide ONE of: source_url (preferred for remote/SSE MCP — fetches the image server-side), file_path (local file, only works with local stdio MCP), or file_data (base64, avoid for large files). Returns a public URL for create_post's media_urls field.",
    {
      source_url: z.string().optional().describe("Public URL of an image or video to download and upload (best for remote MCP — no large payloads)"),
      file_path: z.string().optional().describe("Absolute path to a local image or video file (only works with local/stdio MCP)"),
      file_data: z.string().optional().describe("Base64-encoded file content (avoid for large files — can exhaust context limits)"),
      mime_type: z.string().optional().describe("MIME type when using file_data (e.g. image/png, image/jpeg). Required with file_data."),
      file_name: z.string().optional().describe("Filename (e.g. photo.png). Optional, auto-generated if omitted."),
    },
    async ({ source_url, file_path, file_data, mime_type, file_name }: { source_url?: string; file_path?: string; file_data?: string; mime_type?: string; file_name?: string }) => {
      if (!source_url && !file_path && !file_data) {
        return json({ error: "Provide one of: source_url (URL to fetch), file_path (local file), or file_data (base64-encoded content)" });
      }

      let bytes: Uint8Array;
      let mime: string;
      let name: string;

      if (source_url) {
        // URL mode — fetch the image server-side
        let res: Response;
        try {
          res = await fetch(source_url);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return json({ error: `Failed to fetch URL: ${msg}` });
        }
        if (!res.ok) {
          return json({ error: `Failed to fetch URL: HTTP ${res.status} ${res.statusText}` });
        }

        const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() || "";
        const detectedMime = mime_type || contentType;
        if (!MIME_TO_EXT[detectedMime]) {
          return json({ error: `Unsupported MIME type: ${detectedMime}. Supported: ${Object.keys(MIME_TO_EXT).join(", ")}` });
        }
        mime = detectedMime;

        const urlPath = new URL(source_url).pathname;
        const urlFilename = urlPath.split("/").pop() || "";
        name = file_name || (urlFilename.includes(".") ? urlFilename : `upload.${MIME_TO_EXT[mime]}`);

        const buffer = await res.arrayBuffer();
        bytes = new Uint8Array(buffer);
      } else if (file_data) {
        // Base64 mode
        if (!mime_type) {
          return json({ error: "mime_type is required when using file_data" });
        }
        if (!MIME_TO_EXT[mime_type]) {
          return json({ error: `Unsupported MIME type: ${mime_type}. Supported: ${Object.keys(MIME_TO_EXT).join(", ")}` });
        }
        mime = mime_type;
        name = file_name || `upload.${MIME_TO_EXT[mime_type]}`;

        try {
          bytes = Uint8Array.from(atob(file_data), (c) => c.charCodeAt(0));
        } catch {
          return json({ error: "Invalid base64 data in file_data" });
        }
      } else {
        // File path mode
        const ext = extname(file_path!).toLowerCase();
        const detectedMime = MIME_MAP[ext];
        if (!detectedMime) {
          return json({ error: `Unsupported file type: ${ext}. Supported: ${Object.keys(MIME_MAP).join(", ")}` });
        }
        mime = detectedMime;
        name = basename(file_path!);

        try {
          const buffer = await readFile(file_path!);
          bytes = new Uint8Array(buffer);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return json({ error: `Failed to read file: ${msg}` });
        }
      }

      const blob = new Blob([bytes as unknown as BlobPart], { type: mime });
      const formData = new FormData();
      formData.append("file", blob, name);

      const result = await client.uploadFile("/api/v1/media/upload", formData);
      return json(result);
    }
  );

  server.tool(
    "delete_media",
    "Delete a previously uploaded media file by its public URL.",
    {
      url: z.string().describe("The public URL of the media file to delete"),
    },
    async ({ url }: { url: string }) => {
      const result = await client.delete("/api/v1/media", { url });
      return json(result);
    }
  );
}
