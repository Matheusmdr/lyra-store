export type ResolveServerUrlOptions = {
  publicUrl?: string;
  internalUrl?: string;
  isServer?: boolean;
};

function stripTrailingSlash(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

export function resolveServerUrl({
  publicUrl,
  internalUrl,
  isServer = typeof window === "undefined",
}: ResolveServerUrlOptions): string {
  if (isServer && internalUrl) {
    return stripTrailingSlash(internalUrl);
  }

  const fallback = publicUrl || "http://localhost:3000";
  return stripTrailingSlash(fallback);
}

export function getApiBaseUrl(): string {
  const publicUrl = process.env.NEXT_PUBLIC_SERVER_URL;
  const internalUrl = typeof window === "undefined" ? process.env.SERVER_URL : undefined;

  return resolveServerUrl({
    publicUrl,
    internalUrl,
  });
}
