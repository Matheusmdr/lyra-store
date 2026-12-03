import { seedDatabase } from "@app/db/seed";
import { toNodeHandler } from "better-auth/node";

import { createApp } from "./app";
import { ENV, SHIPPING_FEE_CENTS } from "./env.server";
import { createStoreRouter } from "./routes/store.routes";
import {
  auth,
  db,
  digitalAssetStorageGateway,
  resolveSessionFromHeaders,
  storageGateway,
  storeRepository,
  stripeGateway,
} from "./services";

const port = Number(process.env.PORT ?? "3000");
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT deve ser um inteiro entre 1 e 65535.");
}

async function ensureInitialSeed() {
  if (ENV.NODE_ENV === "production" && ENV.ENABLE_DEMO_ACCOUNTS) {
    throw new Error("ENABLE_DEMO_ACCOUNTS não pode ser habilitado em produção.");
  }

  const productCount = await db.product.count();
  if (productCount === 0 || ENV.ENABLE_DEMO_ACCOUNTS) {
    await seedDatabase(db, { includeDemoAccounts: ENV.ENABLE_DEMO_ACCOUNTS });
    console.log(`Initial catalog seeded${ENV.ENABLE_DEMO_ACCOUNTS ? " with demo accounts" : ""}.`);
  }
}

const app = createApp({
  corsOrigin: ENV.CORS_ORIGIN,
  authHandler: toNodeHandler(auth),
  isProduction: ENV.NODE_ENV === "production",
  checkDatabase: async () => {
    await db.$queryRaw`SELECT 1`;
  },
  registerRoutes: (expressApp) => {
    expressApp.use(
      "/api",
      createStoreRouter({
        repo: storeRepository,
        stripe: stripeGateway,
        storage: storageGateway,
        digitalAssets: digitalAssetStorageGateway,
        resolveSession: resolveSessionFromHeaders,
        webAppUrl: ENV.WEB_APP_URL ?? "http://localhost:3001",
        shippingFeeCents: SHIPPING_FEE_CENTS,
      }),
    );
  },
});

function startServer() {
  const server = app.listen(port, () => {
    console.info(`Server is listening on port ${port}.`);
  });
  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`Received ${signal}; closing the HTTP server.`);

    server.close(() => {
      void db
        .$disconnect()
        .then(() => console.info("Database connections closed."))
        .catch((error: unknown) => {
          console.error("Failed to close database connections.", error);
          process.exitCode = 1;
        });
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

void ensureInitialSeed()
  .then(startServer)
  .catch(async (error: unknown) => {
    console.error(
      "Falha ao inicializar o catálogo. Verifique se as migrations do banco foram aplicadas:",
      error,
    );
    await db.$disconnect();
    process.exitCode = 1;
  });
