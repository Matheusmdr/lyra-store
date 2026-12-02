import "server-only";

import { headers } from "next/headers";
import z from "zod";

import { getApiBaseUrl } from "@/lib/server-url";

export type ServerDataResult<T> =
  | { data: T; errorMessage: null }
  | { data: null; errorMessage: string };

export async function fetchServerData<T>(
  path: string,
  schema: z.ZodType<T>,
  fallbackMessage: string | ((status: number) => string),
): Promise<ServerDataResult<T>> {
  const getFallbackMessage = (status: number) =>
    typeof fallbackMessage === "function" ? fallbackMessage(status) : fallbackMessage;

  try {
    const requestHeaders = await headers();
    const cookie = requestHeaders.get("cookie");
    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
      headers: cookie ? { cookie } : undefined,
    });

    if (!response.ok) return { data: null, errorMessage: getFallbackMessage(response.status) };

    const payload: unknown = await response.json();
    const parsed = schema.safeParse(payload);
    if (!parsed.success) return { data: null, errorMessage: getFallbackMessage(response.status) };

    return { data: parsed.data, errorMessage: null };
  } catch {
    return { data: null, errorMessage: getFallbackMessage(0) };
  }
}
