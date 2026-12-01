import { criarApp } from "./app";
import { fecharBaseDados } from "./config/database";
import { env } from "./config/env";

const app = criarApp();

const servidor = app.listen(env.PORT, () => {
  console.log(`[api] a escutar na porta ${env.PORT} (${env.NODE_ENV})`);
});

function encerrar(sinal: string): void {
  console.log(`[api] sinal ${sinal} recebido; a encerrar`);
  servidor.close(() => {
    void fecharBaseDados()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });
}

process.on("SIGINT", () => encerrar("SIGINT"));
process.on("SIGTERM", () => encerrar("SIGTERM"));
