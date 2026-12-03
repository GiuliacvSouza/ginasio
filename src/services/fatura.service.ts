import * as clienteRepositorio from "../repositories/cliente.repository";
import * as repositorio from "../repositories/fatura.repository";
import type { ListaPaginada } from "../types/api.types";
import type {
  AtualizarFaturaRequest,
  CriarFaturaRequest,
  FaturaResponse
} from "../types/fatura.types";
import { HttpError } from "../utils/http-error";
import { mapearFatura } from "./fatura.mapper";

export interface ConsultaFaturas {
  page: number;
  pageSize: number;
  clienteId?: number;
}

export async function listarFaturas(
  consulta: ConsultaFaturas
): Promise<ListaPaginada<FaturaResponse>> {
  const { linhas, total } = await repositorio.listar(consulta);
  return {
    data: linhas.map(mapearFatura),
    pagination: {
      page: consulta.page,
      pageSize: consulta.pageSize,
      total,
      totalPages: Math.ceil(total / consulta.pageSize)
    }
  };
}

export async function listarFaturasPorCliente(
  clienteId: number,
  page: number,
  pageSize: number
): Promise<ListaPaginada<FaturaResponse>> {
  const cliente = await clienteRepositorio.encontrarPorId(clienteId);
  if (!cliente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  return listarFaturas({ page, pageSize, clienteId });
}

export async function obterFatura(id: number): Promise<FaturaResponse> {
  const fatura = await repositorio.encontrarPorId(id);
  if (!fatura) {
    throw new HttpError(404, "FATURA_NAO_ENCONTRADA", "Fatura nao encontrada");
  }
  return mapearFatura(fatura);
}

export async function criarFatura(dados: CriarFaturaRequest): Promise<FaturaResponse> {
  const cliente = await clienteRepositorio.encontrarPorId(dados.clienteId);
  if (!cliente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  return mapearFatura(await repositorio.criar(dados));
}

export async function atualizarFatura(
  id: number,
  dados: AtualizarFaturaRequest
): Promise<FaturaResponse> {
  if (dados.descontoPercentagem === undefined) {
    throw new HttpError(400, "PEDIDO_INVALIDO", "Desconto obrigatorio");
  }
  const atualizada = await repositorio.atualizarDesconto(id, dados.descontoPercentagem);
  if (!atualizada) {
    const existente = await repositorio.encontrarPorId(id);
    if (existente) {
      throw new HttpError(409, "FATURA_SIMULADA_IMUTAVEL", "O desconto de um documento simulado e fixo");
    }
    throw new HttpError(404, "FATURA_NAO_ENCONTRADA", "Fatura nao encontrada");
  }
  return mapearFatura(atualizada);
}
