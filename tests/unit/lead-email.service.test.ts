import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailSender } from "../../src/integrations/email/email.service";
import * as repositorio from "../../src/repositories/lead.repository";
import { processarLembretesLeads } from "../../src/services/lead-email.service";

vi.mock("../../src/repositories/lead.repository");

const pendente = {
  id: 5,
  email: "potencial@example.test",
  indicado_por_id: 2,
  indicado_em: "2026-01-01T00:00:00.000Z",
  estado: "NOVO" as const,
  tentativas_contacto: 0,
  data_ultimo_contacto: null,
  indicado_por_nome: "Cliente Exemplo"
};

describe("lembretes automaticos de leads", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("envia, incrementa tentativa e marca lead novo como pendente", async () => {
    const remetente: EmailSender = { enviar: vi.fn().mockResolvedValue(undefined) };
    vi.mocked(repositorio.listarContactosPendentes).mockResolvedValue([pendente]);
    vi.mocked(repositorio.enviarLembretePendente).mockImplementation(async (_id, enviar) => {
      await enviar(pendente);
      return true;
    });

    const resultado = await processarLembretesLeads(remetente);

    expect(resultado).toEqual({ enviados: 1, falhados: 0 });
    expect(remetente.enviar).toHaveBeenCalledWith(
      expect.objectContaining({ to: "potencial@example.test" })
    );
    expect(repositorio.enviarLembretePendente).toHaveBeenCalledWith(5, expect.any(Function));
  });

  it("nao incrementa tentativas quando o envio falha", async () => {
    const remetente: EmailSender = {
      enviar: vi.fn().mockRejectedValue(new Error("smtp indisponivel"))
    };
    vi.mocked(repositorio.listarContactosPendentes).mockResolvedValue([pendente]);
    vi.mocked(repositorio.enviarLembretePendente).mockImplementation(async (_id, enviar) => {
      await enviar(pendente);
      return true;
    });

    const resultado = await processarLembretesLeads(remetente);

    expect(resultado).toEqual({ enviados: 0, falhados: 1 });
    expect(remetente.enviar).toHaveBeenCalledOnce();
  });
});
