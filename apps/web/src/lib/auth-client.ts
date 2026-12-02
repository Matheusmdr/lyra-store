import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { getApiBaseUrl } from "./server-url";

export const authClient = createAuthClient({
  baseURL: new URL("/api/auth", getApiBaseUrl()).toString(),
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
        },
      },
    }),
  ],
});

export type ClientSession = typeof authClient.$Infer.Session;
