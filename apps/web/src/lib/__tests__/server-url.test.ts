import { afterEach, describe, it, expect } from "vitest";
import { getApiBaseUrl, resolveServerUrl } from "../server-url";

describe("resolveServerUrl", () => {
  it("retorna publicUrl no lado do cliente quando não há internalUrl", () => {
    const url = resolveServerUrl({
      publicUrl: "http://localhost:3000",
      isServer: false,
    });
    expect(url).toBe("http://localhost:3000");
  });

  it("retorna publicUrl no lado do cliente mesmo com internalUrl definida", () => {
    const url = resolveServerUrl({
      publicUrl: "http://localhost:3000",
      internalUrl: "http://server:3000",
      isServer: false,
    });
    expect(url).toBe("http://localhost:3000");
  });

  it("retorna internalUrl no lado do servidor quando disponível", () => {
    const url = resolveServerUrl({
      publicUrl: "http://localhost:3000",
      internalUrl: "http://server:3000",
      isServer: true,
    });
    expect(url).toBe("http://server:3000");
  });

  it("retorna publicUrl no lado do servidor quando internalUrl não está definida", () => {
    const url = resolveServerUrl({
      publicUrl: "http://localhost:3000",
      isServer: true,
    });
    expect(url).toBe("http://localhost:3000");
  });

  it("usa fallback http://localhost:3000 quando nenhuma URL é fornecida", () => {
    const url = resolveServerUrl({ isServer: false });
    expect(url).toBe("http://localhost:3000");
  });

  it("remove barra final da URL", () => {
    const url = resolveServerUrl({
      publicUrl: "http://localhost:3000/",
      isServer: false,
    });
    expect(url).toBe("http://localhost:3000");
  });

  it("remove barra final da internalUrl no servidor", () => {
    const url = resolveServerUrl({
      internalUrl: "http://server:3000/",
      isServer: true,
    });
    expect(url).toBe("http://server:3000");
  });
});

describe("getApiBaseUrl", () => {
  const originalPublic = process.env.NEXT_PUBLIC_SERVER_URL;
  const originalInternal = process.env.SERVER_URL;

  afterEach(() => {
    if (originalPublic === undefined) {
      delete process.env.NEXT_PUBLIC_SERVER_URL;
    } else {
      process.env.NEXT_PUBLIC_SERVER_URL = originalPublic;
    }
    if (originalInternal === undefined) {
      delete process.env.SERVER_URL;
    } else {
      process.env.SERVER_URL = originalInternal;
    }
  });

  it("prioriza SERVER_URL no ambiente de servidor quando definida", () => {
    process.env.NEXT_PUBLIC_SERVER_URL = "https://api.example.com";
    process.env.SERVER_URL = "http://server:3000/";

    expect(getApiBaseUrl()).toBe("http://server:3000");
  });

  it("usa NEXT_PUBLIC_SERVER_URL quando SERVER_URL não está definida", () => {
    process.env.NEXT_PUBLIC_SERVER_URL = "https://api.example.com/";
    delete process.env.SERVER_URL;

    expect(getApiBaseUrl()).toBe("https://api.example.com");
  });
});
