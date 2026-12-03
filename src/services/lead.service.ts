import * as clienteRepositorio from "../repositories/cliente.repository";
import * as repositorio from "../repositories/lead.repository";
import type { ListaPaginada } from "../types/api.types";
import type {
  CriarLeadRequest,
  EstadoLead,
  LeadResponse,
  TentativaContactoResponse
} from "../types/lead.types";
import {
  TENTATIVAS_CONTACO_MAXIMAS,
  TRANSICOES_LEAD
} from "../types/lead.types";
import { HttpError } from "../utils/http-error";
import { mapearLead } from "./lead.mapper";

export interface ConsultaLeads {
  page: number;
  pageSize: number;
  estado?: EstadoLead;
  indicadoPorId?: number;
}

export async function listarLeads(
  consulta: ConsultaLeads
): Promise<ListaPaginada<LeadResponse>> {
  const { linhas, total } = await repositorio.listar(consulta);
  return {
    data: linhas.map(mapearLead),
    pagination: {
      page: consulta.page,
      pageSize: consulta.pageSize,
      total,
      totalPages: Math.ceil(total / consulta.pageSize)
    }
  };
}

export async function listarLeadsPorCliente(
  clienteId: number,
  page: number,
  pageSize: number
): Promise<ListaPaginada<LeadResponse>> {
  const cliente = await clienteRepositorio.encontrarPorId(clienteId);
  if (!cliente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
  }
  return listarLeads({ page, pageSize, indicadoPorId: clienteId });
}

export async function obterLead(id: number): Promise<LeadResponse> {
  const lead = await repositorio.encontrarPorId(id);
  if (!lead) {
    throw new HttpError(404, "LEAD_NAO_ENCONTRADO", "Lead nao encontrado");
  }
  return mapearLead(lead);
}

export async function criarLead(dados: CriarLeadRequest): Promise<LeadResponse> {
  const email = dados.email.trim().toLowerCase();
  const cliente = await clienteRepositorio.encontrarPorId(dados.indicadoPorId);
  if (!cliente) {
    throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente indicador nao encontrado");
  }
  if (await repositorio.encontrarPorEmail(email)) {
    throw new HttpError(409, "LEAD_EMAIL_DUPLICADO", "Ja existe um lead com este email");
  }
  return mapearLead(
    await repositorio.criar({
      email,
      indicadoPorId: dados.indicadoPorId
    })
  );
}

export async function atualizarEstadoLead(
  id: number,
  novoEstado: EstadoLead
): Promise<LeadResponse> {
  const lead = await repositorio.encontrarPorId(id);
  if (!lead) {
    throw new HttpError(404, "LEAD_NAO_ENCONTRADO", "Lead nao encontrado");
  }
  if (!TRANSICOES_LEAD[lead.estado].includes(novoEstado)) {
    throw new HttpError(
      409,
      "TRANSICAO_INVALIDA",
      `Transicao de ${lead.estado} para ${novoEstado} nao permitida`
    );
  }
  const atualizado = await repositorio.atualizarEstado(id, novoEstado, lead.estado);
  if (!atualizado) {
    if (!(await repositorio.encontrarPorId(id))) {
      throw new HttpError(404, "LEAD_NAO_ENCONTRADO", "Lead nao encontrado");
    }
    throw new HttpError(409, "TRANSICAO_INVALIDA", "O estado do lead foi alterado entretanto");
  }
  return mapearLead(atualizado);
}

export async function registarTentativaContacto(
  id: number
): Promise<TentativaContactoResponse> {
  const atualizado = await repositorio.registarTentativa(id);
  if (!atualizado) {
    const existente = await repositorio.encontrarPorId(id);
    if (!existente) {
      throw new HttpError(404, "LEAD_NAO_ENCONTRADO", "Lead nao encontrado");
    }
    throw new HttpError(
      409,
      "LIMITE_TENTATIVAS",
      "Limite de tentativas de contacto atingido"
    );
  }
  return {
    leadId: atualizado.id,
    tentativasContacto: atualizado.tentativas_contacto,
    limiteAtingido: atualizado.tentativas_contacto >= TENTATIVAS_CONTACO_MAXIMAS
  };
}

export async function eliminarLead(id: number): Promise<void> {
  const eliminado = await repositorio.eliminar(id);
  if (!eliminado) {
    throw new HttpError(404, "LEAD_NAO_ENCONTRADO", "Lead nao encontrado");
  }
}
