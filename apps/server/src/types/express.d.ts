import "http";
import type { RequestAuthSession } from "../middlewares/auth.middleware";

declare module "http" {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

declare global {
  namespace Express {
    interface Locals {
      session?: RequestAuthSession | null;
    }
  }
}

export {};
