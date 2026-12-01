import type { Cliente, ClienteResponse } from "../types/cliente.types";

export function mapearCliente(cliente: Cliente): ClienteResponse {
  return {
    id: cliente.id,
    nome: cliente.nome,
    email: cliente.email,
    morada: cliente.morada,
    nif: cliente.nif,
    numeroCc: cliente.numero_cc,
    genero: cliente.genero,
    estado: cliente.estado,
    vendusClienteId: cliente.vendus_cliente_id,
    criadoEm: cliente.criado_em
  };
}
