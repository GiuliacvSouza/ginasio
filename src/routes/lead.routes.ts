import { Router } from "express";
import * as controlador from "../controllers/lead.controller";
import { autenticar, autorizar, validarSessao } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarLeadSchema,
  criarLeadSchema,
  idLeadSchema,
  listarLeadsQuerySchema,
  registarTentativaSchema
} from "../validators/lead.validators";

export const rotasLead = Router();

rotasLead.use(autenticar, validarSessao);

rotasLead.get("/", validar({ query: listarLeadsQuerySchema }), controlador.listar);
rotasLead.post("/", autorizar("ADMIN", "GESTOR"), validar({ body: criarLeadSchema }), controlador.criar);
rotasLead.get("/:id", validar({ params: idLeadSchema }), controlador.obter);
rotasLead.patch(
  "/:id",
  autorizar("ADMIN", "GESTOR"),
  validar({ params: idLeadSchema, body: atualizarLeadSchema }),
  controlador.atualizar
);
rotasLead.patch(
  "/:id/estado",
  autorizar("ADMIN", "GESTOR"),
  validar({ params: idLeadSchema, body: atualizarLeadSchema }),
  controlador.atualizar
);
rotasLead.post(
  "/:id/tentativas-contacto",
  autorizar("ADMIN", "GESTOR"),
  validar({ params: idLeadSchema, body: registarTentativaSchema }),
  controlador.registarTentativa
);
rotasLead.delete("/:id", autorizar("ADMIN"), validar({ params: idLeadSchema }), controlador.eliminar);
