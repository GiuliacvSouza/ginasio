import type { Lead, LeadResponse } from "../types/lead.types";

export function mapearLead(lead: Lead): LeadResponse {
  return {
    id: lead.id,
    email: lead.email,
    indicadoPorId: lead.indicado_por_id,
    indicadoEm: lead.indicado_em,
    estado: lead.estado,
    tentativasContacto: lead.tentativas_contacto
  };
}
