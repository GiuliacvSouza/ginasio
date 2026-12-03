import request from "supertest";
import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { criarApp } from "../../src/app";
import { env } from "../../src/config/env";

const app = criarApp();

describe("estrutura HTTP e tratamento de erros", () => {
  it("responde ao health check publico", async () => {
    const resposta = await request(app).get("/health");
    expect(resposta.status).toBe(200);
    expect(resposta.body.status).toBe("ok");
    expect(resposta.headers["x-request-id"]).toBeDefined();
  });

  it("devolve 404 estruturado para rota inexistente", async () => {
    const resposta = await request(app).get("/rota-inexistente");
    expect(resposta.status).toBe(404);
    expect(resposta.body.error.code).toBe("ROUTE_NOT_FOUND");
  });

  it("valida o corpo de login antes de o processar", async () => {
    const resposta = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "ab", password: "curta" });
    expect(resposta.status).toBe(400);
    expect(resposta.body.error.code).toBe("VALIDATION_ERROR");
    expect(resposta.body.error.details.length).toBeGreaterThan(0);
  });

  it("exige autenticacao nos modulos operacionais", async () => {
    expect((await request(app).get("/api/v1/clientes")).status).toBe(401);
    expect((await request(app).get("/api/v1/clientes/1/leads")).status).toBe(401);
    expect((await request(app).get("/api/v1/clientes/1/faturas")).status).toBe(401);
    expect((await request(app).get("/api/v1/leads")).status).toBe(401);
    expect((await request(app).get("/api/v1/faturas")).status).toBe(401);
    expect((await request(app).get("/api/v1/integracoes/vendus/estado")).status).toBe(401);
    expect(
      (await request(app).post("/api/v1/integracoes/vendus/clientes/1/sincronizar")).status
    ).toBe(401);
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/v1/health/db")).status).toBe(401);
    expect((await request(app).get("/health/db")).status).toBe(401);
  });

  it("devolve 400 estruturado para JSON invalido preservando X-Request-Id", async () => {
    const resposta = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .set("X-Request-Id", "pedido-json-invalido")
      .send('{"username":"abc",');
    expect(resposta.status).toBe(400);
    expect(resposta.body.error.code).toBe("INVALID_JSON");
    expect(resposta.headers["x-request-id"]).toBe("pedido-json-invalido");
    expect(resposta.body.error.requestId).toBe("pedido-json-invalido");
  });

  it("devolve 413 estruturado para corpo acima do limite", async () => {
    const resposta = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "a".repeat(110 * 1024), password: "palavra-passe-longa" });
    expect(resposta.status).toBe(413);
    expect(resposta.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(resposta.body.error.requestId).toBeDefined();
  });

  it("nao expoe cabecalho de tecnologia do servidor", async () => {
    const resposta = await request(app).get("/health");
    expect(resposta.headers["x-powered-by"]).toBeUndefined();
  });

  it.each([
    { sub: 1, username: "teste" },
    { sub: 0, username: "teste", exp: Math.floor(Date.now() / 1000) + 60 },
    { sub: 1.5, username: "teste", exp: Math.floor(Date.now() / 1000) + 60 }
  ])("rejeita JWT sem expiracao ou com sub invalido (%j)", async (payload) => {
    const token = jwt.sign(payload, env.JWT_SECRET, {
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });
    const resposta = await request(app)
      .get("/api/v1/integracoes/vendus/estado")
      .set("Authorization", `Bearer ${token}`);
    expect(resposta.status).toBe(401);
  });
});
