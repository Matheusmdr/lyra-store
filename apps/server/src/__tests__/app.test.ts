import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { z } from "zod";
import { createApp, HttpError, type CreateAppOptions } from "../app";

function buildApp(overrides: Partial<CreateAppOptions> = {}) {
  return createApp({
    corsOrigin: "http://localhost:3001",
    ...overrides,
  });
}

describe("createApp", () => {
  describe("GET /", () => {
    it("responde com 200 OK", async () => {
      const app = buildApp();
      const res = await request(app).get("/");

      expect(res.status).toBe(200);
      expect(res.text).toBe("OK");
    });

    it("applies security headers and removes the Express signature", async () => {
      const res = await request(buildApp()).get("/");

      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.headers["x-powered-by"]).toBeUndefined();
    });
  });

  describe("GET /health", () => {
    it("retorna status ok sem verificação de banco de dados", async () => {
      const app = buildApp();
      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: "ok",
        service: "api",
        database: "skipped",
      });
      expect(res.body.timestamp).toBeDefined();
    });

    it("retorna status ok quando o banco de dados está acessível", async () => {
      const checkDatabase = vi.fn().mockResolvedValue(undefined);
      const app = buildApp({ checkDatabase });

      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: "ok",
        service: "api",
        database: "ok",
      });
      expect(checkDatabase).toHaveBeenCalledOnce();
    });

    it("retorna 503 quando o banco de dados está inacessível", async () => {
      const checkDatabase = vi.fn().mockRejectedValue(new Error("connection refused"));
      const app = buildApp({ checkDatabase });

      const res = await request(app).get("/health");

      expect(res.status).toBe(503);
      expect(res.body).toMatchObject({
        status: "degraded",
        service: "api",
        database: "error",
      });
    });
  });

  describe("404 handler", () => {
    it("retorna 404 JSON para rotas inexistentes", async () => {
      const app = buildApp();
      const res = await request(app).get("/rota-que-nao-existe");

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        error: "Rota não encontrada",
        path: "/rota-que-nao-existe",
      });
    });
  });

  describe("Error handler", () => {
    it("trata HttpError com statusCode e mensagem corretos", async () => {
      const app = buildApp({
        registerRoutes: (router) => {
          router.get("/test-http-error", () => {
            throw new HttpError(422, "Entidade não processável", { field: "email" });
          });
        },
      });

      const res = await request(app).get("/test-http-error");

      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({
        error: "Entidade não processável",
        details: { field: "email" },
      });
    });

    it("trata JSON inválido no corpo da requisição", async () => {
      const app = buildApp({
        registerRoutes: (router) => {
          router.post("/test-json", (_req, res) => {
            res.json({ ok: true });
          });
        },
      });

      const res = await request(app)
        .post("/test-json")
        .set("Content-Type", "application/json")
        .send("{invalid json}");

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("JSON inválido no corpo da requisição");
    });

    it("retorna 413 quando o corpo JSON excede o limite", async () => {
      const res = await request(buildApp())
        .post("/test-json")
        .set("Content-Type", "application/json")
        .send(JSON.stringify({ value: "x".repeat(101 * 1024) }));

      expect(res.status).toBe(413);
      expect(res.body.error).toBe("Corpo da requisição excede o limite permitido.");
    });

    it("não devolve o valor inválido do corpo nos detalhes do Zod", async () => {
      const app = buildApp({
        registerRoutes: (router) => {
          router.post("/test-zod", (req, res) => {
            z.object({ token: z.string() }).parse(req.body);
            res.json({ ok: true });
          });
        },
      });

      const res = await request(app).post("/test-zod").send({ token: { secret: "private" } });

      expect(res.status).toBe(400);
      expect(res.body.issues[0]).not.toHaveProperty("input");
      expect(JSON.stringify(res.body)).not.toContain("private");
    });

    it("oculta detalhes de erro interno em produção", async () => {
      const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const app = buildApp({
        isProduction: true,
        registerRoutes: (router) => {
          router.get("/test-internal", () => {
            throw new Error("stack trace sensível");
          });
        },
      });

      const res = await request(app).get("/test-internal");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Erro interno do servidor");
      expect(res.body.error).not.toContain("stack trace");
      expect(errorLog).toHaveBeenCalledWith("Unhandled API request error", {
        method: "GET",
        path: "/test-internal",
        error: "Error",
      });
      errorLog.mockRestore();
    });

    it("mostra mensagem de erro em desenvolvimento", async () => {
      const app = buildApp({
        isProduction: false,
        registerRoutes: (router) => {
          router.get("/test-dev-error", () => {
            throw new Error("algo deu errado");
          });
        },
      });

      const res = await request(app).get("/test-dev-error");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("algo deu errado");
    });
  });

  describe("CORS", () => {
    it("inclui headers CORS na resposta", async () => {
      const app = buildApp({ corsOrigin: "http://localhost:3001" });

      const res = await request(app)
        .options("/")
        .set("Origin", "http://localhost:3001")
        .set("Access-Control-Request-Method", "POST");

      expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3001");
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
    });

    it("permite métodos PUT, PATCH e DELETE", async () => {
      const app = buildApp({ corsOrigin: "http://localhost:3001" });

      const res = await request(app)
        .options("/")
        .set("Origin", "http://localhost:3001")
        .set("Access-Control-Request-Method", "PUT");

      const methods = res.headers["access-control-allow-methods"];
      expect(methods).toContain("PUT");
      expect(methods).toContain("PATCH");
      expect(methods).toContain("DELETE");
    });
  });

  describe("rawBody capture", () => {
    it("captura o rawBody apenas na rota do webhook", async () => {
      let capturedRawBody: Buffer | undefined;

      const app = buildApp({
        registerRoutes: (router) => {
          router.post("/api/webhooks/stripe", (req, res) => {
            capturedRawBody = req.rawBody;
            res.json({ ok: true });
          });
        },
      });

      await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .send(JSON.stringify({ payment: "data" }));

      expect(capturedRawBody).toBeInstanceOf(Buffer);
      expect(capturedRawBody?.toString()).toBe(JSON.stringify({ payment: "data" }));
    });
  });

  describe("Auth handler", () => {
    it("encaminha requisições /api/auth/* para o handler de autenticação", async () => {
      const authHandler = vi.fn((_req, res) => {
        res.json({ session: "mock" });
      });

      const app = buildApp({ authHandler });

      const res = await request(app).get("/api/auth/session");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ session: "mock" });
      expect(authHandler).toHaveBeenCalled();
    });
  });
});
