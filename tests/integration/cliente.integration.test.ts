import bcrypt from "bcrypt";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { criarApp } from "../../src/app";
import { fecharBaseDados, pool, verificarBaseDados } from "../../src/config/database";

const executar = process.env.RUN_DB_TESTS === "1";
const describeBd = executar ? describe : describe.skip;
const app = criarApp();
const sufixo = Date.now();
const username = `teste_${sufixo}`;
const nif = String(100000000 + (sufixo % 899999999)).slice(0, 9);
let token = "";
let clienteId = 0;

describeBd("integracao com PostgreSQL", () => {
  beforeAll(async () => {
    const hash = await bcrypt.hash("palavra-passe-de-teste", 10);
    await pool.query(
      "INSERT INTO public.utilizador (username, password_hash) VALUES ($1, $2)",
      [username, hash]
    );
    const resposta = await request(app)
      .post("/api/v1/auth/login")
      .send({ username, password: "palavra-passe-de-teste" });
    token = resposta.body.accessToken;
  });

  afterAll(async () => {
    await pool.query("DELETE FROM public.utilizador WHERE username = $1", [username]);
    await fecharBaseDados();
  });

  it("consegue ligar à base de dados", async () => {
    expect((await verificarBaseDados()).disponivel).toBe(true);
  });

  it("cria e consulta cliente com DTO camelCase", async () => {
    const criacao = await request(app)
      .post("/api/v1/clientes")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Cliente Integracao", nif, estado: "NAO_PAGO" });
    expect(criacao.status).toBe(201);
    expect(criacao.body).toHaveProperty("numeroCc", null);
    expect(criacao.body).toHaveProperty("criadoEm");
    expect(criacao.body).not.toHaveProperty("password_hash");
    clienteId = criacao.body.id;

    const consulta = await request(app)
      .get(`/api/v1/clientes/${clienteId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(consulta.status).toBe(200);
    expect(consulta.body.nome).toBe("Cliente Integracao");
  });

  it("rejeita NIF invalido e estado invalido", async () => {
    expect(
      (
        await request(app)
          .post("/api/v1/clientes")
          .set("Authorization", `Bearer ${token}`)
          .send({ nome: "Invalido", nif: "123", estado: "NAO_PAGO" })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post("/api/v1/clientes")
          .set("Authorization", `Bearer ${token}`)
          .send({ nome: "Invalido", estado: "PENDENTE" })
      ).status
    ).toBe(400);
  });

  it("bloqueia eliminacao de cliente com lead e valida restricoes SQL", async () => {
    const email = `lead-${sufixo}@example.test`;
    await pool.query(
      "INSERT INTO public.lead (email, indicado_por_id) VALUES ($1, $2)",
      [email, clienteId]
    );

    const eliminacao = await request(app)
      .delete(`/api/v1/clientes/${clienteId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(eliminacao.status).toBe(409);

    await expect(
      pool.query("INSERT INTO public.lead (email, indicado_por_id) VALUES ($1, $2)", [email, clienteId])
    ).rejects.toMatchObject({ code: "23505" });
    await expect(
      pool.query(
        "INSERT INTO public.lead (email, indicado_por_id) VALUES ($1, $2)",
        [`outro-${sufixo}@example.test`, 999999999]
      )
    ).rejects.toMatchObject({ code: "23503" });
    await expect(
      pool.query(
        "UPDATE public.lead SET tentativas_contacto = 4 WHERE indicado_por_id = $1",
        [clienteId]
      )
    ).rejects.toMatchObject({ code: "23514" });
    await expect(
      pool.query(
        "INSERT INTO public.fatura (cliente_id, desconto_percentagem) VALUES ($1, $2)",
        [clienteId, 101]
      )
    ).rejects.toMatchObject({ code: "23514" });

    const fatura = await pool.query<{ id: number }>(
      "INSERT INTO public.fatura (cliente_id, desconto_percentagem) VALUES ($1, $2) RETURNING id",
      [clienteId, 5]
    );
    expect(fatura.rows[0].id).toBeGreaterThan(0);
    await pool.query("DELETE FROM public.fatura WHERE cliente_id = $1", [clienteId]);
    await pool.query("DELETE FROM public.lead WHERE indicado_por_id = $1", [clienteId]);
    await pool.query("DELETE FROM public.cliente WHERE id = $1", [clienteId]);
  });
});
