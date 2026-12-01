import request from "supertest";
import { describe, expect, it } from "vitest";
import { criarApp } from "../../src/app";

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

  it("exige autenticacao nos clientes e no estado Vendus", async () => {
    expect((await request(app).get("/api/v1/clientes")).status).toBe(401);
    expect((await request(app).get("/api/v1/integracoes/vendus/estado")).status).toBe(401);
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
  });

  it("nao expoe cabecalho de tecnologia do servidor", async () => {
    const resposta = await request(app).get("/health");
    expect(resposta.headers["x-powered-by"]).toBeUndefined();
  });
});
