import { Router } from "express";
import * as controlador from "../controllers/vendus.controller";
import { autenticar } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import { idClienteSchema } from "../validators/cliente.validators";
import { idDocumentoVendusSchema } from "../validators/vendus.validators";

export const rotasVendus = Router();

rotasVendus.use(autenticar);
rotasVendus.get("/estado", controlador.estado);
rotasVendus.post(
  "/clientes/:id/sincronizar",
  validar({ params: idClienteSchema }),
  controlador.sincronizarCliente
);
rotasVendus.post("/faturas", controlador.emitirDocumento);
rotasVendus.get(
  "/faturas/:id/estado",
  validar({ params: idDocumentoVendusSchema }),
  controlador.estadoDocumento
);
