import { Router } from "express";
import { rotasAuth } from "./auth.routes";
import { rotasCliente } from "./cliente.routes";
import { rotasFatura } from "./fatura.routes";
import { rotasSaude } from "./health.routes";
import { rotasLead } from "./lead.routes";
import { rotasVendus } from "./vendus.routes";
import { rotasUtilizador } from "./utilizador.routes";

export const rotasApi = Router();

rotasApi.use("/health", rotasSaude);
rotasApi.use("/auth", rotasAuth);
rotasApi.use("/utilizadores", rotasUtilizador);
rotasApi.use("/clientes", rotasCliente);
rotasApi.use("/leads", rotasLead);
rotasApi.use("/faturas", rotasFatura);
rotasApi.use("/integracoes/vendus", rotasVendus);
