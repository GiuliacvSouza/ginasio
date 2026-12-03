import { Router } from "express";
import * as controlador from "../controllers/lead.controller";
import { autenticar } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarLeadSchema,
  criarLeadSchema,
  idLeadSchema,
  listarLeadsQuerySchema,
  registarTentativaSchema
} from "../validators/lead.validators";

export const rotasLead = Router();

rotasLead.use(autenticar);

rotasLead.get("/", validar({ query: listarLeadsQuerySchema }), controlador.listar);
rotasLead.post("/", validar({ body: criarLeadSchema }), controlador.criar);
rotasLead.get("/:id", validar({ params: idLeadSchema }), controlador.obter);
rotasLead.patch(
  "/:id",
  validar({ params: idLeadSchema, body: atualizarLeadSchema }),
  controlador.atualizar
);
rotasLead.patch(
  "/:id/estado",
  validar({ params: idLeadSchema, body: atualizarLeadSchema }),
  controlador.atualizar
);
rotasLead.post(
  "/:id/tentativas-contacto",
  validar({ params: idLeadSchema, body: registarTentativaSchema }),
  controlador.registarTentativa
);
rotasLead.delete("/:id", validar({ params: idLeadSchema }), controlador.eliminar);
