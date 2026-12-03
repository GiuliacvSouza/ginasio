export const ESTADOS_LEAD = [
  "NOVO",
  "PENDENTE",
  "SEM_RESPOSTA",
  "RECUSADO",
  "INSCRITO"
] as const;

export type EstadoLead = (typeof ESTADOS_LEAD)[number];

export const TRANSICOES_LEAD: Readonly<Record<EstadoLead, readonly EstadoLead[]>> = {
  NOVO: ["PENDENTE"],
  PENDENTE: ["SEM_RESPOSTA", "RECUSADO", "INSCRITO"],
  SEM_RESPOSTA: ["PENDENTE", "RECUSADO", "INSCRITO"],
  RECUSADO: [],
  INSCRITO: []
};

export const TENTATIVAS_CONTACO_MAXIMAS = 3;

export interface Lead {
  id: number;
  email: string;
  indicado_por_id: number;
  indicado_em: string;
  estado: EstadoLead;
  tentativas_contacto: number;
  data_ultimo_contacto: string | null;
}

export interface LeadResponse {
  id: number;
  email: string;
  indicadoPorId: number;
  indicadoEm: string;
  estado: EstadoLead;
  tentativasContacto: number;
}

export interface CriarLeadRequest {
  email: string;
  indicadoPorId: number;
}

export interface AtualizarLeadRequest {
  estado?: EstadoLead;
}

export interface TentativaContactoResponse {
  leadId: number;
  tentativasContacto: number;
  limiteAtingido: boolean;
}
