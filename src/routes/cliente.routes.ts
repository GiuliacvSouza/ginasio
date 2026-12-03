import { Router } from "express";
import * as controlador from "../controllers/cliente.controller";
import * as controladorFatura from "../controllers/fatura.controller";
import * as controladorLead from "../controllers/lead.controller";
import { autenticar, autorizar, validarSessao } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarClienteSchema,
  criarClienteSchema,
  idClienteSchema,
  listarClientesQuerySchema
} from "../validators/cliente.validators";
import { listarFaturasQuerySchema } from "../validators/fatura.validators";
import { listarLeadsQuerySchema } from "../validators/lead.validators";

export const rotasCliente = Router();

rotasCliente.use(autenticar, validarSessao);

rotasCliente.get("/", validar({ query: listarClientesQuerySchema }), controlador.listar);
rotasCliente.post("/", autorizar("ADMIN", "GESTOR"), validar({ body: criarClienteSchema }), controlador.criar);
rotasCliente.get(
  "/:id/leads",
  validar({ params: idClienteSchema, query: listarLeadsQuerySchema.pick({ page: true, pageSize: true }) }),
  controladorLead.listarPorCliente
);
rotasCliente.get(
  "/:id/faturas",
  autorizar("ADMIN", "GESTOR"),
  validar({ params: idClienteSchema, query: listarFaturasQuerySchema.pick({ page: true, pageSize: true }) }),
  controladorFatura.listarPorCliente
);
rotasCliente.get("/:id", validar({ params: idClienteSchema }), controlador.obter);
rotasCliente.patch(
  "/:id",
  autorizar("ADMIN", "GESTOR"),
  validar({ params: idClienteSchema, body: atualizarClienteSchema }),
  controlador.atualizar
);
rotasCliente.delete("/:id", autorizar("ADMIN"), validar({ params: idClienteSchema }), controlador.eliminar);
