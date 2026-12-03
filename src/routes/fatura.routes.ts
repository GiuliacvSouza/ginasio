import { Router } from "express";
import * as controlador from "../controllers/fatura.controller";
import { autenticar, autorizar, validarSessao } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarFaturaSchema,
  criarFaturaSchema,
  idFaturaSchema,
  listarFaturasQuerySchema
} from "../validators/fatura.validators";

export const rotasFatura = Router();

rotasFatura.use(autenticar, validarSessao, autorizar("ADMIN", "GESTOR"));

rotasFatura.get("/", validar({ query: listarFaturasQuerySchema }), controlador.listar);
rotasFatura.post("/", autorizar("ADMIN"), validar({ body: criarFaturaSchema }), controlador.criar);
rotasFatura.get("/:id", validar({ params: idFaturaSchema }), controlador.obter);
rotasFatura.patch(
  "/:id",
  autorizar("ADMIN"),
  validar({ params: idFaturaSchema, body: atualizarFaturaSchema }),
  controlador.atualizar
);
