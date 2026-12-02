import { describe, it, expect } from "vitest";
import { parseOrigins, shouldUseSecureCookies } from "../index";

describe("parseOrigins", () => {
  it("retorna um único origin sem separador", () => {
    expect(parseOrigins("http://localhost:3001")).toEqual(["http://localhost:3001"]);
  });

  it("divide múltiplos origins separados por vírgula", () => {
    const result = parseOrigins("http://localhost:3001,https://app.example.com");
    expect(result).toEqual(["http://localhost:3001", "https://app.example.com"]);
  });

  it("remove espaços em branco entre origins", () => {
    const result = parseOrigins("  http://a.com ,  http://b.com  ");
    expect(result).toEqual(["http://a.com", "http://b.com"]);
  });

  it("ignora entradas vazias entre origens válidas", () => {
    const result = parseOrigins("http://a.com,,http://b.com,");
    expect(result).toEqual(["http://a.com", "http://b.com"]);
  });

  it("remove origens duplicadas e barras finais", () => {
    expect(parseOrigins("https://app.example.com/,https://app.example.com")).toEqual([
      "https://app.example.com",
    ]);
  });

  it.each(["", "*", "https://app.example.com/path", "javascript:alert(1)"])(
    "rejeita uma origem inválida: %s",
    (origin) => {
      expect(() => parseOrigins(origin)).toThrow();
    },
  );

  it("permite apenas origens válidas ao lado de entradas vazias", () => {
    expect(parseOrigins("https://app.example.com,,")).toEqual(["https://app.example.com"]);
  });
});

describe("shouldUseSecureCookies", () => {
  it("retorna true em produção com HTTPS", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://api.example.com",
      }),
    ).toBe(true);
  });

  it("retorna false em produção sem HTTPS", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "http://api.example.com",
      }),
    ).toBe(false);
  });

  it("retorna false em desenvolvimento com HTTPS", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: "development",
        BETTER_AUTH_URL: "https://localhost:3000",
      }),
    ).toBe(false);
  });

  it("retorna false em desenvolvimento sem HTTPS", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: "development",
        BETTER_AUTH_URL: "http://localhost:3000",
      }),
    ).toBe(false);
  });

  it("retorna false quando NODE_ENV é undefined", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: undefined,
        BETTER_AUTH_URL: "https://api.example.com",
      }),
    ).toBe(false);
  });

  it("retorna false em ambiente de testes", () => {
    expect(
      shouldUseSecureCookies({
        NODE_ENV: "test",
        BETTER_AUTH_URL: "https://api.example.com",
      }),
    ).toBe(false);
  });
});

