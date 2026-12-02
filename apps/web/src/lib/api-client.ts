import z from "zod";

import { getApiBaseUrl } from "./server-url";

const errorPayloadSchema = z.object({ error: z.string() }).passthrough();
const validationIssuesSchema = z.object({
  issues: z.array(z.object({
    path: z.array(z.union([z.string(), z.number()])).optional(),
    message: z.string().optional(),
  })),
});

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : "/" + path;
  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(baseUrl + normalizedPath, {
    ...init,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorPayload = errorPayloadSchema.safeParse(payload);
    const baseMessage = errorPayload.success
      ? errorPayload.data.error
      : "Erro na requisição (" + response.status + ")";
    const issuePayload = validationIssuesSchema.safeParse(payload);
    const issueMessage = issuePayload.success
      ? issuePayload.data.issues
          .map((issue) => {
            const pathMessage = issue.path?.join(" →") ?? "";
            return [pathMessage, issue.message ?? ""].filter(Boolean).join(": ");
          })
          .filter(Boolean)
          .join(" ")
      : "";
    const message = issueMessage ? baseMessage + ": " + issueMessage : baseMessage;
    throw new ApiError(response.status, message, payload);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      response.status,
      "A resposta do servidor não corresponde ao contrato esperado.",
      parsed.error.issues,
    );
  }

  return parsed.data;
}