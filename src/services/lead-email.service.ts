import { env } from "../config/env";
import type { EmailSender } from "../integrations/email/email.service";
import { EmailService } from "../integrations/email/email.service";
import * as repositorio from "../repositories/lead.repository";
import { registarAuditoria } from "../utils/audit";

const LIMITE_POR_CICLO = 25;

export interface ResultadoLembretes {
  enviados: number;
  falhados: number;
}

export async function processarLembretesLeads(
  remetente: EmailSender,
  deveParar: () => boolean = () => false
): Promise<ResultadoLembretes> {
  const pendentes = await repositorio.listarContactosPendentes(LIMITE_POR_CICLO);
  let enviados = 0;
  let falhados = 0;

  for (const lead of pendentes) {
    if (deveParar()) break;
    try {
      const enviado = await repositorio.enviarLembretePendente(lead.id, (contacto) =>
        remetente.enviar({
          to: contacto.email,
          subject: "A sua indicacao para o Ginasio",
          text: [
            "Ola,",
            "",
            `${contacto.indicado_por_nome} indicou o nosso ginasio e gostariamos de falar consigo.`,
            "Se ainda nao teve oportunidade de responder, basta responder a este email.",
            "",
            "Com os melhores cumprimentos,",
            "Equipa do Ginasio"
          ].join("\n")
        })
      );
      if (enviado) {
        enviados += 1;
        registarAuditoria("lead.lembrete_enviado", { leadId: lead.id });
      }
    } catch {
      falhados += 1;
      console.warn(`[email] falha ao enviar lembrete do lead ${lead.id}`);
    }
  }

  return { enviados, falhados };
}

export function iniciarAgendadorEmails(
  remetente: EmailSender = new EmailService()
): () => Promise<void> {
  if (!env.EMAIL_ENABLED) {
    console.log("[email] automacao de lembretes desativada");
    return async () => undefined;
  }

  let emExecucao: Promise<void> | undefined;
  let parado = false;
  const executar = async (): Promise<void> => {
    try {
      const resultado = await processarLembretesLeads(remetente, () => parado);
      if (resultado.enviados > 0 || resultado.falhados > 0) {
        console.log(
          `[email] lembretes: ${resultado.enviados} enviados, ${resultado.falhados} falhados`
        );
      }
    } catch {
      console.warn("[email] ciclo de lembretes falhou");
    } finally {
      emExecucao = undefined;
    }
  };

  const iniciarCiclo = (): void => {
    if (!parado && !emExecucao) emExecucao = executar();
  };
  const inicial = setTimeout(iniciarCiclo, 5000);
  const intervalo = setInterval(iniciarCiclo, env.EMAIL_AUTOMATION_INTERVAL_MS);
  inicial.unref();
  intervalo.unref();

  return async () => {
    parado = true;
    clearTimeout(inicial);
    clearInterval(intervalo);
    await emExecucao;
  };
}
