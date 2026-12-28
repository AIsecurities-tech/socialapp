export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fields?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AdminApiError";
  }

  /** "message (field: reason)" so a validation failure is never opaque. */
  get detail(): string {
    if (!this.fields) return this.message;
    const parts = Object.entries(this.fields)
      .map(([field, messages]) => `${field}: ${messages?.[0] ?? "invalid"}`)
      .filter(Boolean);
    return parts.length ? `${this.message} (${parts.join("; ")})` : this.message;
  }
}

export async function adminApi<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, { cache: "no-store", ...init });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data && typeof data === "object" && typeof data.error === "string"
      ? data.error
      : "The admin operation could not be completed.";
    const fields = data && typeof data === "object" && data.fields && typeof data.fields === "object"
      ? (data.fields as Record<string, string[]>)
      : undefined;
    throw new AdminApiError(message, response.status, fields);
  }
  return data as T;
}
