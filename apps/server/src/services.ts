import { createAuth } from "@app/auth";
import { createPrismaClient } from "@app/db";
import { fromNodeHeaders } from "better-auth/node";
import type { IncomingHttpHeaders } from "node:http";

import { ENV } from "./env.server";
import { createS3StorageGateway } from "./lib/s3";
import { createStripeGateway } from "./lib/stripe";
import type { RequestAuthSession } from "./middlewares/auth.middleware";
import { createPrismaStoreRepository } from "./repositories/store.repository";

export const db = createPrismaClient(ENV);
export const auth = createAuth(ENV, db);
export const storeRepository = createPrismaStoreRepository(db);
export const stripeGateway = createStripeGateway({
  secretKey: ENV.STRIPE_SECRET_KEY,
  webhookSecret: ENV.STRIPE_WEBHOOK_SECRET,
});
export const storageGateway = createS3StorageGateway({
  endpoint: ENV.S3_ENDPOINT ?? "http://localhost:9000",
  region: ENV.S3_REGION ?? "us-east-1",
  accessKeyId: ENV.S3_ACCESS_KEY_ID ?? "minioadmin",
  secretAccessKey: ENV.S3_SECRET_ACCESS_KEY ?? "minioadmin",
  bucket: ENV.S3_BUCKET ?? "lyra-products",
  publicUrl: ENV.S3_PUBLIC_URL ?? "http://localhost:9000/lyra-products",
});
export const digitalAssetStorageGateway = createS3StorageGateway({
  endpoint: ENV.S3_ENDPOINT ?? "http://localhost:9000",
  region: ENV.S3_REGION ?? "us-east-1",
  accessKeyId: ENV.S3_ACCESS_KEY_ID ?? "minioadmin",
  secretAccessKey: ENV.S3_SECRET_ACCESS_KEY ?? "minioadmin",
  bucket: `${ENV.S3_BUCKET ?? "lyra-products"}-private`,
  publicUrl: "",
  publicRead: false,
});

export async function resolveSessionFromHeaders(
  headers: IncomingHttpHeaders,
): Promise<RequestAuthSession | null> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(headers),
  });

  if (!session?.user) {
    return null;
  }

  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: typeof session.user.role === "string" ? session.user.role : "CUSTOMER",
    },
  };
}
