import { parseOrigins } from "@app/auth";
import cors from "cors";
import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import helmet from "helmet";
import { ZodError } from "zod";

export class HttpError extends Error {
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export type CreateAppOptions = {
  corsOrigin: string;
  authHandler?: RequestHandler;
  checkDatabase?: () => Promise<void>;
  isProduction?: boolean;
  registerRoutes?: (app: express.Express) => void;
};

export function createApp(options: CreateAppOptions) {
  const app = express();
  const allowedOrigins = parseOrigins(options.corsOrigin);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    }),
  );

  if (options.authHandler) {
    app.all("/api/auth{/*path}", options.authHandler);
  }

  app.use(
    express.json({
      limit: "100kb",
      verify: (req, _res, buf) => {
        if (req.url?.split("?")[0] === "/api/webhooks/stripe") {
          req.rawBody = Buffer.from(buf);
        }
      },
    }),
  );

  app.get("/", (_req, res) => {
    res.status(200).send("OK");
  });

  if (options.registerRoutes) {
    options.registerRoutes(app);
  }

  app.get("/health", async (_req, res) => {
    const timestamp = new Date().toISOString();

    if (!options.checkDatabase) {
      res.status(200).json({
        status: "ok",
        service: "api",
        database: "skipped",
        timestamp,
      });
      return;
    }

    try {
      await options.checkDatabase();
      res.status(200).json({
        status: "ok",
        service: "api",
        database: "ok",
        timestamp,
      });
    } catch {
      res.status(503).json({
        status: "degraded",
        service: "api",
        database: "error",
        timestamp,
      });
    }
  });

  app.use((req, res) => {
    res.status(404).json({
      error: "Rota não encontrada",
      path: req.originalUrl,
    });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    if (err instanceof HttpError) {
      res.status(err.statusCode).json({
        error: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      });
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: "Dados inválidos",
        issues: err.issues.map(({ code, path, message }) => ({ code, path, message })),
      });
      return;
    }

    if (err && typeof err === "object" && "type" in err && err.type === "entity.too.large") {
      res.status(413).json({ error: "Corpo da requisição excede o limite permitido." });
      return;
    }

    if (err && typeof err === "object" && "name" in err && err.name === "MulterError") {
      const code = "code" in err ? err.code : undefined;
      const statusCode = code === "LIMIT_FILE_SIZE" ? 413 : 400;
      res.status(statusCode).json({
        error: statusCode === 413 ? "O arquivo excede o limite permitido." : "Upload inválido.",
      });
      return;
    }

    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
      res.status(400).json({
        error: "JSON inválido no corpo da requisição",
      });
      return;
    }

    const message =
      options.isProduction || !(err instanceof Error)
        ? "Erro interno do servidor"
        : err.message;

    console.error("Unhandled API request error", {
      method: req.method,
      path: req.path,
      error: err instanceof Error ? err.name : "UnknownError",
      ...(!options.isProduction
        ? { message: err instanceof Error ? err.message : "Unknown error" }
        : {}),
    });
    res.status(500).json({ error: message });
  });

  return app;
}

