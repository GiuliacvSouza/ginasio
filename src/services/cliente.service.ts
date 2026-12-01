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
}

export async function listarClientes(consulta: ConsultaClientes): Promise<ListaPaginada<ClienteResponse>> {
  const { linhas, total } = await repositorio.listar(consulta);
  return {
    data: linhas.map(mapearCliente),
    pagination: {
      page: consulta.page,
      pageSize: consulta.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / consulta.pageSize))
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
  return mapearCliente(await repositorio.criar(dados));
}

export async function atualizarCliente(
  id: number,
  dados: AtualizarClienteRequest
): Promise<ClienteResponse> {
  const existente = await repositorio.encontrarPorId(id);
  if (!existente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  const atualizado = await repositorio.atualizar(id, dados);
  return mapearCliente(atualizado);
}

export async function eliminarCliente(id: number): Promise<void> {
  const existente = await repositorio.encontrarPorId(id);
  if (!existente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  const dependencias = await repositorio.contarDependencias(id);
  if (dependencias.faturas > 0 || dependencias.leads > 0) {
    throw new HttpError(
      409,
      "CLIENTE_COM_DEPENDENCIAS",
      "Nao e possivel eliminar um cliente com faturas ou leads associados",
      dependencias
    );
  }
  await repositorio.eliminar(id);
}
