import type { Database } from "@app/db";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

export type AuthConfig = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
  NODE_ENV?: "development" | "production" | "test";
};

export function parseOrigins(originConfig: string): string[] {
  const configuredOrigins = originConfig
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins.length === 0) {
    throw new Error("CORS_ORIGIN deve conter ao menos uma origem HTTP ou HTTPS.");
  }

  const origins = configuredOrigins.map((origin) => {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error(`Origem inválida em CORS_ORIGIN: ${origin}`);
    }

    if (
      !["http:", "https:"].includes(parsedOrigin.protocol) ||
      parsedOrigin.pathname !== "/" ||
      parsedOrigin.search !== "" ||
      parsedOrigin.hash !== "" ||
      parsedOrigin.username !== "" ||
      parsedOrigin.password !== ""
    ) {
      throw new Error(`CORS_ORIGIN aceita apenas origens HTTP ou HTTPS sem caminhos: ${origin}`);
    }

    return parsedOrigin.origin;
  });

  return [...new Set(origins)];
}

export function shouldUseSecureCookies(env: Pick<AuthConfig, "BETTER_AUTH_URL" | "NODE_ENV">): boolean {
  return env.NODE_ENV === "production" && env.BETTER_AUTH_URL.startsWith("https://");
}

export function createAuth(
  env: AuthConfig,
  database: Database,
  extraOrigins: readonly string[] = [],
) {
  const useSecureCookies = shouldUseSecureCookies(env);

  return betterAuth({
    database: prismaAdapter(database, {
      provider: "postgresql",
    }),
    trustedOrigins: [...parseOrigins(env.CORS_ORIGIN), ...extraOrigins],
    emailAndPassword: { enabled: true },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "CUSTOMER",
          input: false,
        },
      },
    },
    advanced: {
      defaultCookieAttributes: {
        sameSite: useSecureCookies ? "none" : "lax",
        secure: useSecureCookies,
        httpOnly: true,
      },
    },
    plugins: [],
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
export type Session = AuthInstance["$Infer"]["Session"];
export type SessionUser = Session["user"];
