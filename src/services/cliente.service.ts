import * as repositorio from "../repositories/cliente.repository";
import type {
  AtualizarClienteRequest,
  ClienteResponse,
  CriarClienteRequest,
  EstadoCliente
} from "../types/cliente.types";
import type { ListaPaginada } from "../types/api.types";
import { HttpError } from "../utils/http-error";
import { mapearCliente } from "./cliente.mapper";

export interface ConsultaClientes {
  page: number;
  pageSize: number;
  estado?: EstadoCliente;
  q?: string;
  pesquisarEmail?: boolean;
}

export async function listarClientes(consulta: ConsultaClientes): Promise<ListaPaginada<ClienteResponse>> {
  const { linhas, total } = await repositorio.listar(consulta);
  return {
    data: linhas.map(mapearCliente),
    pagination: {
      page: consulta.page,
      pageSize: consulta.pageSize,
      total,
      totalPages: Math.ceil(total / consulta.pageSize)
    }
  };
}

export async function obterCliente(id: number): Promise<ClienteResponse> {
  const cliente = await repositorio.encontrarPorId(id);
  if (!cliente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  return mapearCliente(cliente);
}

export async function criarCliente(dados: CriarClienteRequest): Promise<ClienteResponse> {
  return mapearCliente(
    await repositorio.criar({
      ...dados,
      email: dados.email === undefined || dados.email === null
        ? dados.email
        : dados.email.trim().toLowerCase()
    })
  );
}

export async function atualizarCliente(
  id: number,
  dados: AtualizarClienteRequest
): Promise<ClienteResponse> {
  const normalizados = {
    ...dados,
    ...(dados.email === undefined || dados.email === null
      ? {}
      : { email: dados.email.trim().toLowerCase() })
  };
  const atualizado = await repositorio.atualizar(id, normalizados);
  if (!atualizado) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  return mapearCliente(atualizado);
}

export async function eliminarCliente(id: number): Promise<void> {
  const dependencias = await repositorio.contarDependencias(id);
  if (dependencias.faturas > 0 || dependencias.leads > 0) {
    throw new HttpError(
      409,
      "CLIENTE_COM_DEPENDENCIAS",
      "Nao e possivel eliminar um cliente com faturas ou leads associados",
      dependencias
    );
  }
  if (!(await repositorio.eliminar(id))) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
}
