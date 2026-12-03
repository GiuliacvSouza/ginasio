import { criarApp } from "./app";
import { fecharBaseDados } from "./config/database";
import { env } from "./config/env";
import { iniciarAgendadorEmails } from "./services/lead-email.service";

const app = criarApp();

const servidor = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`[api] a escutar na porta ${env.PORT} (${env.NODE_ENV})`);
});

const pararAgendadorEmails = iniciarAgendadorEmails();

let aEncerrar = false;
function encerrar(sinal: string): void {
  if (aEncerrar) return;
  aEncerrar = true;
  console.log(`[api] sinal ${sinal} recebido; a encerrar`);
  const emailsParados = pararAgendadorEmails();
  servidor.close(() => {
    void emailsParados.then(fecharBaseDados)
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });
}

process.on("SIGINT", () => encerrar("SIGINT"));
process.on("SIGTERM", () => encerrar("SIGTERM"));
