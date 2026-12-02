import type { NextFunction, Request, Response } from "express";
import type { IncomingHttpHeaders } from "node:http";

import { HttpError } from "../app";

export type AuthSessionUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
};

export type RequestAuthSession = {
  user: AuthSessionUser;
};

export type SessionResolver = (headers: IncomingHttpHeaders) => Promise<RequestAuthSession | null>;

// Session is attached via res.locals.session at runtime

export function createAuthMiddlewares(resolveSession: SessionResolver) {
  async function attachOptionalSession(req: Request, res: Response, next: NextFunction) {
    res.locals.session = await resolveSession(req.headers);
    next();
  }

  async function requireAuth(req: Request, res: Response, next: NextFunction) {
    const session =
      res.locals.session !== undefined ? res.locals.session : await resolveSession(req.headers);
    if (!session?.user) {
      throw new HttpError(401, "Autenticação necessária para acessar este recurso.");
    }
    res.locals.session = session;
    next();
  }

  async function requireAdmin(req: Request, res: Response, next: NextFunction) {
    const session =
      res.locals.session !== undefined ? res.locals.session : await resolveSession(req.headers);
    if (!session?.user) {
      throw new HttpError(401, "Autenticação necessária para acessar este recurso.");
    }
    if (session.user.role !== "ADMIN") {
      throw new HttpError(403, "Acesso restrito a administradores.");
    }
    res.locals.session = session;
    next();
  }

  return {
    attachOptionalSession,
    requireAuth,
    requireAdmin,
  };
}
