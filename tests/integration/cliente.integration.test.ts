import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setTimeout as esperar } from "node:timers/promises";
import request from "supertest";
import { criarApp } from "../../src/app";
import { fecharBaseDados, pool, verificarBaseDados } from "../../src/config/database";
import { processarLembretesLeads } from "../../src/services/lead-email.service";
import { env } from "../../src/config/env";

const executar = process.env.RUN_DB_TESTS === "1";
const describeBd = executar ? describe : describe.skip;
const app = criarApp();
const sufixo = Date.now();
const username = `teste_${sufixo}`;
const nif = String(100000000 + (sufixo % 899999999)).slice(0, 9);
let token = "";
let clienteId = 0;
let adminId = 0;
const prefixoUtilizador = `audit_${sufixo}`;
const password = "palavra-passe-de-teste";

describeBd("integracao com PostgreSQL", () => {
  beforeAll(async () => {
    const bootstrap = () => request(app).post("/api/v1/auth/bootstrap-admin")
      .set("Authorization", `Bootstrap ${env.ADMIN_BOOTSTRAP_SECRET}`).send({ username, password });
    const invalid = await request(app).post("/api/v1/auth/bootstrap-admin").send({ username, password });
    expect(invalid.status).toBe(401);
    const iniciais = await Promise.all([bootstrap(), bootstrap()]);
    expect(iniciais.map(resposta => resposta.status).sort()).toEqual([201, 409]);
    expect(iniciais.find(resposta => resposta.status === 409)?.body.error.code).toBe("BOOTSTRAP_CONCLUIDO");
    const criado = iniciais.find(resposta => resposta.status === 201)?.body;
    expect(criado).toMatchObject({ username, perfil: "ADMIN" });
    expect(criado).not.toHaveProperty("password_hash");
    adminId = criado.id;
    const resposta = await request(app)
      .post("/api/v1/auth/login")
      .send({ username, password: "palavra-passe-de-teste" });
    token = resposta.body.accessToken;
    expect(resposta.status).toBe(200);
  });

  afterAll(async () => {
    await pool.query("DELETE FROM public.fatura WHERE cliente_id = $1", [clienteId]);
    await pool.query("DELETE FROM public.lead WHERE indicado_por_id = $1", [clienteId]);
    await pool.query("DELETE FROM public.cliente WHERE id = $1", [clienteId]);
    await pool.query("DELETE FROM public.utilizador WHERE username = $1", [username]);
    await pool.query("DELETE FROM public.utilizador WHERE left(username, length($1)) = $1", [prefixoUtilizador]);
    await fecharBaseDados();
  });

  it("consegue ligar à base de dados", async () => {
    expect((await verificarBaseDados()).disponivel).toBe(true);
    const resposta = await request(app).get("/api/v1/health/db").set("Authorization", `Bearer ${token}`);
    expect(resposta.status).toBe(200);
    expect(resposta.body.database).toBe("connected");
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
  });

  it("valida pesquisa literal e listas aninhadas", async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const vazia = await request(app).get("/api/v1/clientes").set(auth).query({ q: "%_\\" });
    expect(vazia.status).toBe(200);
    expect(vazia.body.pagination).toMatchObject({ total: 0, totalPages: 0 });

    const leads = await request(app).get(`/api/v1/clientes/${clienteId}/leads`).set(auth);
    const faturas = await request(app).get(`/api/v1/clientes/${clienteId}/faturas`).set(auth);
    expect(leads.status).toBe(200);
    expect(faturas.status).toBe(200);
    expect(leads.body.data[0].indicadoPorId).toBe(clienteId);
    expect(faturas.body.data[0].descontoPercentagem).toBe(5);
  });

  it.each([
    {
      tabela: "lead",
      inserir: "INSERT INTO public.lead (indicado_por_id, email) VALUES ($1, $2) RETURNING id"
    },
    {
      tabela: "fatura",
      inserir: "INSERT INTO public.fatura (cliente_id, desconto_percentagem) VALUES ($1, 0) RETURNING id"
    }
  ])("devolve 409 se uma dependência de $tabela for confirmada durante o DELETE", async ({ tabela, inserir }) => {
    const auth = { Authorization: `Bearer ${token}` };
    const criado = await request(app).post("/api/v1/clientes").set(auth)
      .send({ nome: `Cliente concorrência ${tabela}`, estado: "NAO_PAGO" }).expect(201);
    const id = Number(criado.body.id);
    const caminho = `/api/v1/clientes/${id}`;
    const transacao = await pool.connect();
    let eliminacao: Promise<request.Response> | undefined;
    let dependenciaId: number | undefined;

    try {
      await transacao.query("BEGIN");
      const { rows: [sessao] } = await transacao.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
      const parametros = tabela === "lead" ? [id, `corrida-${sufixo}@example.test`] : [id];
      const { rows: [dependencia] } = await transacao.query<{ id: number }>(inserir, parametros);
      dependenciaId = dependencia.id;

      eliminacao = request(app).delete(caminho).set(auth).then(resposta => resposta);
      // The FK holds a lock on the customer. Once DELETE is blocked, the pre-check has already run.
      const limite = Date.now() + 5000;
      let bloqueada = false;
      while (!bloqueada && Date.now() < limite) {
        const { rows: [atividade] } = await pool.query<{ bloqueada: boolean }>(
          `SELECT EXISTS (
            SELECT 1 FROM pg_stat_activity
            WHERE query LIKE 'DELETE FROM public.cliente%'
              AND $1 = ANY(pg_blocking_pids(pid))
          ) AS bloqueada`,
          [sessao.pid]
        );
        bloqueada = atividade.bloqueada;
        if (!bloqueada) await esperar(20);
      }
      expect(bloqueada).toBe(true);

      await transacao.query("COMMIT");
      const resposta = await eliminacao;
      expect(resposta.status).toBe(409);
      expect(resposta.body.error).toMatchObject({
        code: "CLIENTE_COM_DEPENDENCIAS",
        requestId: resposta.headers["x-request-id"]
      });
      await request(app).get(caminho).set(auth).expect(200);
      const dependencias = await request(app).get(`${caminho}/${tabela === "lead" ? "leads" : "faturas"}`).set(auth).expect(200);
      expect(dependencias.body.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: dependenciaId })]));
    } finally {
      try {
        await transacao.query("ROLLBACK");
      } finally {
        transacao.release();
        await eliminacao?.catch(() => undefined);
        const limpar = tabela === "lead" ? "DELETE FROM public.lead WHERE id = $1" : "DELETE FROM public.fatura WHERE id = $1";
        if (dependenciaId !== undefined) await pool.query(limpar, [dependenciaId]);
        await pool.query("DELETE FROM public.cliente WHERE id = $1", [id]);
      }
    }
  });

  it("impede emails de lead duplicados e consolida apenas um lembrete concorrente", async () => {
    const email = `lead-${sufixo}@example.test`;
    await expect(
      pool.query("INSERT INTO public.lead (email, indicado_por_id) VALUES ($1, $2)", [email.toUpperCase(), clienteId])
    ).rejects.toMatchObject({ code: "23505", constraint: "uq_lead_email_lower" });

    const falha = vi.fn().mockRejectedValue(new Error("SMTP indisponivel"));
    expect(await processarLembretesLeads({ enviar: falha })).toEqual({ falhados: 1, enviados: 0 });

    const enviar = vi.fn().mockResolvedValue(undefined);
    const ciclos = await Promise.all([
      processarLembretesLeads({ enviar }),
      processarLembretesLeads({ enviar })
    ]);
    expect(ciclos.reduce((soma, ciclo) => soma + ciclo.enviados, 0)).toBe(1);
    expect(enviar).toHaveBeenCalledOnce();
    const { rows } = await pool.query(
      "SELECT estado, tentativas_contacto, data_ultimo_contacto FROM public.lead WHERE email = $1", [email]
    );
    expect(rows[0]).toMatchObject({ estado: "PENDENTE", tentativas_contacto: 1 });
    expect(rows[0].data_ultimo_contacto).toBeInstanceOf(Date);
    expect(await processarLembretesLeads({ enviar })).toEqual({ falhados: 0, enviados: 0 });

    const auth = { Authorization: `Bearer ${token}` };
    const duplicado = await request(app).post("/api/v1/leads").set(auth)
      .send({ email: email.toUpperCase(), indicadoPorId: clienteId });
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.error.code).toBe("LEAD_EMAIL_DUPLICADO");
  });

  it("persiste uma unica sincronizacao Vendus mock e bloqueia a emissao", async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const caminho = `/api/v1/integracoes/vendus/clientes/${clienteId}/sincronizar`;
    const respostas = await Promise.all([
      request(app).post(caminho).set(auth),
      request(app).post(caminho).set(auth)
    ]);
    expect(respostas.map((resposta) => resposta.status)).toEqual([200, 200]);
    expect(respostas.map((resposta) => resposta.body.criado).sort()).toEqual([false, true]);
    expect(respostas[0].body.vendusClienteId).toBe(respostas[1].body.vendusClienteId);

    const estado = await request(app).get("/api/v1/integracoes/vendus/faturas/123/estado").set(auth);
    expect(estado.body).toMatchObject({ id: 123, status: "N" });
    const emissao = await request(app).post("/api/v1/integracoes/vendus/faturas").set(auth);
    expect(emissao.status).toBe(501);
    expect(emissao.body.error.code).toBe("EMISSAO_FISCAL_DESATIVADA");
  });

  it("aplica o limite de login a pedidos concorrentes", async () => {
    const respostas = await Promise.all(
      Array.from({ length: env.LOGIN_MAX_ATTEMPTS + 2 }, () =>
        request(app).post("/api/v1/auth/login")
          .send({ username: `ausente_${sufixo}`, password: "palavra-passe-de-teste" })
      )
    );
    expect(respostas.filter(({ status }) => status === 401)).toHaveLength(env.LOGIN_MAX_ATTEMPTS);
    const bloqueadas = respostas.filter(({ status }) => status === 429);
    expect(bloqueadas).toHaveLength(2);
    expect(Number(bloqueadas[0].headers["retry-after"])).toBeGreaterThan(0);
  });

  it("faz CRUD de utilizadores, aplica RBAC e revoga sessoes", async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const gestorNome = prefixoUtilizador + "_gestor";
    const criarConta = (nome: string, perfil?: string) =>
      request(app).post("/api/v1/utilizadores").set(auth).send({ username: nome, password, perfil });
    const sair = (jwt: string) => request(app).post("/api/v1/auth/logout").set("Authorization", `Bearer ${jwt}`);
    const loginConta = async (username: string, passwordConta = password) => {
      const resposta = await request(app).post("/api/v1/auth/login").send({ username, password: passwordConta });
      expect(resposta.status).toBe(200);
      return { Authorization: `Bearer ${resposta.body.accessToken}` };
    };
    const gestor = await criarConta(gestorNome, "GESTOR");
    const viewer = await criarConta(prefixoUtilizador + "_viewer");
    expect(gestor.status).toBe(201);
    expect(viewer.body.perfil).toBe("VISUALIZADOR");
    expect((await criarConta(gestorNome, "GESTOR")).body.error.code).toBe("USERNAME_DUPLICADO");
    expect((await request(app).get("/api/v1/utilizadores?page=1&pageSize=2").set(auth)).body.pagination.pageSize).toBe(2);
    expect((await request(app).get(`/api/v1/utilizadores/${gestor.body.id}`).set(auth)).body.perfil).toBe("GESTOR");
    expect((await request(app).delete(`/api/v1/utilizadores/${adminId}`).set(auth)).body.error.code).toBe("ULTIMO_ADMIN");
    expect((await request(app).patch(`/api/v1/utilizadores/${adminId}`).set(auth).send({ perfil: "GESTOR" })).status).toBe(409);

    await request(app).patch(`/api/v1/clientes/${clienteId}`).set(auth).send({ email: "vista@example.test", estado: "PAGO" }).expect(200);
    const acessoViewer = await loginConta(viewer.body.username);
    expect((await request(app).get(`/api/v1/clientes/${clienteId}`).set(acessoViewer)).body.email).toBeNull();
    expect((await request(app).get("/api/v1/clientes?q=vista%40example.test").set(acessoViewer)).body.pagination.total).toBe(0);
    expect((await request(app).get(`/api/v1/clientes/${clienteId}/leads`).set(acessoViewer)).body.data[0].email).toBeNull();
    await request(app).get("/api/v1/faturas").set(acessoViewer).expect(403);
    await request(app).get("/api/v1/utilizadores").set(acessoViewer).expect(403);
    await request(app).post("/api/v1/leads").set(acessoViewer).send({}).expect(403);

    const acessoGestor = await loginConta(gestorNome);
    await request(app).patch(`/api/v1/clientes/${clienteId}`).set(acessoGestor).send({ estado: "CANCELADO" }).expect(403);
    await request(app).post("/api/v1/clientes").set(acessoGestor).send({ nome: "Ficticio", estado: "PAGO" }).expect(403);
    await request(app).post("/api/v1/faturas").set(acessoGestor).send({}).expect(403);
    await request(app).get("/api/v1/integracoes/vendus/estado").set(acessoGestor).expect(403);
    await request(app).get("/api/v1/faturas").set(acessoGestor).expect(200);

    const novoNome = prefixoUtilizador + "_gestor2";
    const novaPassword = password + "-nova";
    await request(app).patch(`/api/v1/utilizadores/${gestor.body.id}`).set(auth)
      .send({ username: novoNome, password: novaPassword, perfil: "VISUALIZADOR" }).expect(200);
    await request(app).get("/api/v1/auth/me").set(acessoGestor).expect(401);
    await request(app).get("/api/v1/health/db").set(acessoGestor).expect(401);
    const acessoNovo = await loginConta(novoNome, novaPassword);
    expect((await request(app).get("/api/v1/auth/me").set(acessoNovo)).body.perfil).toBe("VISUALIZADOR");
    await sair(acessoNovo.Authorization.slice(7)).expect(204);
    await request(app).get("/api/v1/auth/me").set(acessoNovo).expect(401);
    await request(app).delete(`/api/v1/utilizadores/${gestor.body.id}`).set(auth).expect(204);
    await request(app).get(`/api/v1/utilizadores/${gestor.body.id}`).set(auth).expect(404);
  });

  it("cobre as operacoes autenticadas de clientes, leads, faturas e Vendus", async () => {
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).get("/health/db").set(auth).expect(200);
    const temporario = await request(app).post("/api/v1/clientes").set(auth).send({ nome: "Temporario", estado: "NAO_PAGO" }).expect(201);
    const id = temporario.body.id;
    const email = `efemero-${sufixo}@example.test`;
    const lead = await request(app).post("/api/v1/leads").set(auth).send({ email, indicadoPorId: id }).expect(201);
    const caminho = `/api/v1/leads/${lead.body.id}`;
    await request(app).get(caminho).set(auth).expect(200);
    await request(app).get(`/api/v1/leads?indicadoPorId=${id}&estado=NOVO`).set(auth).expect(200);
    await request(app).patch(caminho).set(auth).send({ estado: "PENDENTE" }).expect(200);
    await request(app).patch(caminho + "/estado").set(auth).send({ estado: "NOVO" }).expect(409);
    await request(app).patch(caminho + "/estado").set(auth).send({ estado: "INSCRITO" }).expect(200);
    for (let n = 1; n <= 3; n++) {
      const tentativa = await request(app).post(caminho + "/tentativas-contacto").set(auth).send({}).expect(200);
      expect(tentativa.body.tentativasContacto).toBe(n);
    }
    await request(app).post(caminho + "/tentativas-contacto").set(auth).send({}).expect(409);
    await request(app).delete(caminho).set(auth).expect(204);
    await request(app).delete(`/api/v1/clientes/${id}`).set(auth).expect(204);

    const fatura = await request(app).post("/api/v1/faturas").set(auth).send({ clienteId, descontoPercentagem: 0 }).expect(201);
    await request(app).get(`/api/v1/faturas/${fatura.body.id}`).set(auth).expect(200);
    await request(app).patch(`/api/v1/faturas/${fatura.body.id}`).set(auth).send({ descontoPercentagem: 100 }).expect(200);
    const lista = await request(app).get(`/api/v1/faturas?clienteId=${clienteId}`).set(auth).expect(200);
    expect(lista.body.data.find((item: { id: number }) => item.id === fatura.body.id)?.descontoPercentagem).toBe(100);
    const estado = await request(app).get("/api/v1/integracoes/vendus/estado").set(auth).expect(200);
    expect(estado.body.fiscalOperationsEnabled).toBe(false);
    const vendus = "/api/v1/integracoes/vendus/faturas";
    const simulacao = { simular: true, clienteId, referenciaOperacao: `audit-${sufixo}`, descontoPercentagem: 12.34 };
    const enviar = () => request(app).post(vendus).set(auth).send(simulacao);
    const resultados = await Promise.all([enviar(), enviar()]);
    expect(resultados.map(resposta => resposta.status).sort()).toEqual([200, 201]);
    const local = resultados[0].body.fatura;
    expect(resultados[1].body.fatura.id).toBe(local.id);
    expect(resultados[0].body.simulado).toBe(true);
    await request(app).post(vendus).set(auth).send({ ...simulacao, descontoPercentagem: 50 }).expect(409);
    await request(app).get(`${vendus}/${local.vendusDocumentoId}/estado`).set(auth).expect(200);
    await request(app).patch(`/api/v1/faturas/${local.id}`).set(auth).send({ descontoPercentagem: 90 }).expect(409);
    await request(app).post(vendus).set(auth).expect(501);
  });
});
