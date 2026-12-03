import { query } from "../config/database";
import type { AtualizarClienteRequest, Cliente, EstadoCliente } from "../types/cliente.types";

const COLUNAS =
  "id, nome, email, morada, nif, numero_cc, genero, estado, vendus_cliente_id, criado_em";

export interface OpcoesListagem {
  page: number;
  pageSize: number;
  estado?: EstadoCliente;
  q?: string;
  pesquisarEmail?: boolean;
}

export async function listar(
  opcoes: OpcoesListagem
): Promise<{ linhas: Cliente[]; total: number }> {
  const condicoes: string[] = [];
  const parametros: unknown[] = [];

  if (opcoes.estado !== undefined) {
    parametros.push(opcoes.estado);
    condicoes.push(`estado = $${parametros.length}`);
  }
  if (opcoes.q !== undefined) {
    parametros.push(opcoes.q);
    const termo = `LOWER($${parametros.length})`;
    const nome = `POSITION(${termo} IN LOWER(nome)) > 0`;
    const email = `POSITION(${termo} IN LOWER(COALESCE(email, ''))) > 0`;
    condicoes.push(opcoes.pesquisarEmail === false ? nome : `(${nome} OR ${email})`);
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(" AND ")}` : "";
  const offset = (opcoes.page - 1) * opcoes.pageSize;
  parametros.push(opcoes.pageSize, offset);

  const linhas = await query<Cliente>(
    `SELECT ${COLUNAS} FROM public.cliente ${where}
     ORDER BY id ASC LIMIT $${parametros.length - 1} OFFSET $${parametros.length}`,
    parametros
  );

  const contagem = await query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM public.cliente ${where}`,
    parametros.slice(0, -2)
  );

  return { linhas, total: Number(contagem[0]?.total ?? 0) };
}

export async function encontrarPorId(id: number): Promise<Cliente | null> {
  const linhas = await query<Cliente>(
    `SELECT ${COLUNAS} FROM public.cliente WHERE id = $1 LIMIT 1`,
    [id]
  );
  return linhas[0] ?? null;
}

export async function atualizarVendusClienteId(
  id: number,
  vendusClienteId: string
): Promise<Cliente | null> {
  const linhas = await query<Cliente>(
    `UPDATE public.cliente SET vendus_cliente_id = $2 WHERE id = $1 AND vendus_cliente_id IS NULL
     RETURNING ${COLUNAS}`,
    [id, vendusClienteId]
  );
  return linhas[0] ?? null;
}

export async function criar(dados: {
  nome: string;
  email?: string | null;
  morada?: string | null;
  nif?: string | null;
  numeroCc?: string | null;
  genero?: string | null;
  estado: EstadoCliente;
}): Promise<Cliente> {
  const linhas = await query<Cliente>(
    `INSERT INTO public.cliente
       (nome, email, morada, nif, numero_cc, genero, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUNAS}`,
    [
      dados.nome,
      dados.email ?? null,
      dados.morada ?? null,
      dados.nif ?? null,
      dados.numeroCc ?? null,
      dados.genero ?? null,
      dados.estado
    ]
  );
  return linhas[0];
}

const MAPA_COLUNAS: Record<keyof AtualizarClienteRequest, string> = {
  nome: "nome",
  email: "email",
  morada: "morada",
  nif: "nif",
  numeroCc: "numero_cc",
  genero: "genero",
  estado: "estado"
};

export async function atualizar(id: number, dados: AtualizarClienteRequest): Promise<Cliente | null> {
  const entradas = Object.entries(dados).filter(([, valor]) => valor !== undefined);
  const atribuicoes = entradas.map(
    ([chave], indice) => `${MAPA_COLUNAS[chave as keyof AtualizarClienteRequest]} = $${indice + 1}`
  );
  const valores = entradas.map(([, valor]) => valor ?? null);
  valores.push(id);

  const linhas = await query<Cliente>(
    `UPDATE public.cliente SET ${atribuicoes.join(", ")} WHERE id = $${valores.length}
     RETURNING ${COLUNAS}`,
    valores
  );
  return linhas[0] ?? null;
}

export async function contarDependencias(
  id: number
): Promise<{ faturas: number; leads: number }> {
  const linhas = await query<{ faturas: string; leads: string }>(
    `SELECT
       (SELECT COUNT(*)::text FROM public.fatura WHERE cliente_id = $1) AS faturas,
       (SELECT COUNT(*)::text FROM public.lead WHERE indicado_por_id = $1) AS leads`,
    [id]
  );
  return {
    faturas: Number(linhas[0]?.faturas ?? 0),
    leads: Number(linhas[0]?.leads ?? 0)
  };
}

export async function eliminar(id: number): Promise<boolean> {
  const linhas = await query("DELETE FROM public.cliente WHERE id = $1 RETURNING id", [id]);
  return linhas.length > 0;
}
