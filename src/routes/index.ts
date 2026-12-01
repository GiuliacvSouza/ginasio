import { Router } from "express";
import { rotasAuth } from "./auth.routes";
import { rotasCliente } from "./cliente.routes";
import { rotasSaude } from "./health.routes";
import { rotasVendus } from "./vendus.routes";

export const rotasApi = Router();

rotasApi.use("/health", rotasSaude);
rotasApi.use("/auth", rotasAuth);
rotasApi.use("/clientes", rotasCliente);
rotasApi.use("/integracoes/vendus", rotasVendus);
