export interface SooshieClientConfig {
  apiKey: string;
  baseUrl: string;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: { code: string; message: string; details?: unknown[] };
  pagination?: { next_cursor: string | null; limit: number };
  count?: number;
}

export class SooshieClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: SooshieClientConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
  }

  async request<T = unknown>(
    method: string,
    path: string,
    options?: { body?: unknown; params?: Record<string, string> }
  ): Promise<ApiResponse<T>> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (options?.params) {
      for (const [key, value] of Object.entries(options.params)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, value);
        }
      }
    }

    const res = await fetch(url.toString(), {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      ...(options?.body ? { body: JSON.stringify(options.body) } : {}),
    });

    const json = await res.json();

    if (!res.ok) {
      const error = json.error ?? { code: "UNKNOWN", message: res.statusText };
      throw new Error(`Sooshie API error (${error.code}): ${error.message}`);
    }

    return json as ApiResponse<T>;
  }

  async get<T = unknown>(path: string, params?: Record<string, string>) {
    return this.request<T>("GET", path, { params });
  }

  async post<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("POST", path, { body });
  }

  async patch<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, { body });
  }

  async delete<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("DELETE", path, { body });
  }

  async uploadFile<T = unknown>(
    path: string,
    formData: FormData
  ): Promise<ApiResponse<T>> {
    const url = new URL(`${this.baseUrl}${path}`);

    const res = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        // Do NOT set Content-Type — fetch auto-sets multipart boundary
      },
      body: formData,
    });

    const json = await res.json();

    if (!res.ok) {
      const error = json.error ?? { code: "UNKNOWN", message: res.statusText };
      throw new Error(`Sooshie API error (${error.code}): ${error.message}`);
    }

    return json as ApiResponse<T>;
  }

  async requestSSE(
    path: string,
    body: unknown
  ): Promise<string> {
    const url = new URL(`${this.baseUrl}${path}`);
    const res = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      const error = (json as any).error ?? { code: "UNKNOWN", message: res.statusText };
      throw new Error(`Sooshie API error (${error.code}): ${error.message}`);
    }

    const text = await res.text();
    const chunks: string[] = [];
    for (const line of text.split("\n")) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") break;
        try {
          const parsed = JSON.parse(data);
          if (parsed.text) chunks.push(parsed.text);
        } catch {
          chunks.push(data);
        }
      }
    }
    return chunks.join("");
  }
}
