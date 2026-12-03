import { HttpError } from "../../utils/http-error";
import * as faturas from "../../repositories/fatura.repository";
import { obterCliente } from "../../services/cliente.service";
import { mapearFatura } from "../../services/fatura.mapper";
import { VendusClient } from "./vendus.client";
import type { VendusDocumento, VendusEstado, VendusResultadoCliente } from "./vendus.types";

export interface DadosClienteVendus {
  id: number;
  nome: string;
  nif: string | null;
  email: string | null;
  morada: string | null;
  vendusClienteId: string | null;
}

export class VendusService {
  constructor(private readonly client: VendusClient = new VendusClient()) {}

  estado(): VendusEstado {
    return this.client.estado;
  }

  async sincronizarCliente(cliente: DadosClienteVendus): Promise<VendusResultadoCliente> {
    if (cliente.vendusClienteId) {
      return { vendusClienteId: cliente.vendusClienteId, criado: false };
    }
    if (this.client.estado.mode === "live") {
      throw new HttpError(
        501,
        "INTEGRACAO_PENDENTE",
        "Sincronizacao real com o Vendus pendente de validacao e credenciais aprovadas"
      );
    }
    if (!cliente.nif) {
      throw new HttpError(
        422,
        "NIF_OBRIGATORIO",
        "E necessario NIF para preparar a sincronizacao com o Vendus"
      );
    }

    const existentes = await this.client.procurarClientePorNif(cliente.nif);
    if (existentes.length > 0) {
      const encontrado = existentes[0];
      return { vendusClienteId: String(encontrado.id), criado: false };
    }

    const criado = await this.client.criarCliente({
      name: cliente.nome,
      fiscal_id: cliente.nif,
      email: cliente.email ?? undefined,
      address: cliente.morada ?? undefined,
      external_reference: `CLIENTE_LOCAL_${cliente.id}`
    }, cliente.id);
    return { vendusClienteId: String(criado.id), criado: true };
  }

  async estadoDocumento(id: string): Promise<VendusDocumento> {
    if (this.client.estado.mode === "live") {
      throw new HttpError(501, "INTEGRACAO_PENDENTE", "Consulta real pendente de validacao e aprovacao");
    }
    if (id.startsWith("MOCK-")) {
      const fatura = await faturas.encontrarSimuladaPorDocumento(id);
      if (!fatura) throw new HttpError(404, "FATURA_NAO_ENCONTRADA", "Documento simulado inexistente");
      const documento = await this.client.obterDocumento(id);
      return { ...documento, date: new Date(fatura.emitida_em).toISOString() };
    }
    return this.client.obterDocumento(id);
  }

  async simularDocumento(dados: {
    clienteId: number;
    referenciaOperacao: string;
    descontoPercentagem: number;
  }) {
    if (this.client.estado.mode !== "mock") return this.emitirDocumento();

    await obterCliente(dados.clienteId);
    const documentoId = `MOCK-${dados.referenciaOperacao}`;
    const nova = await faturas.criarSimulada(dados.clienteId, documentoId, dados.descontoPercentagem);
    if (nova) return { criado: true, fatura: mapearFatura(nova) };
    const anterior = await faturas.encontrarSimuladaPorDocumento(documentoId);
    if (!anterior || anterior.cliente_id !== dados.clienteId || Number(anterior.desconto_percentagem) !== dados.descontoPercentagem) {
      throw new HttpError(409, "REFERENCIA_OPERACAO_DUPLICADA", "A referencia ja foi usada com outros dados");
    }
    return { criado: false, fatura: mapearFatura(anterior) };
  }

  async emitirDocumento(): Promise<never> {
    throw new HttpError(
      501,
      "EMISSAO_FISCAL_DESATIVADA",
      "Emissao de documentos fiscais desativada ate validacao fiscal e aprovacao da equipa"
    );
  }
}
