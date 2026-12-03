import { Router } from "express";
import * as controlador from "../controllers/utilizador.controller";
import { autenticar, autorizar, validarSessao } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarUtilizadorSchema, idUtilizadorSchema, listarUtilizadoresSchema, registarUtilizadorSchema
} from "../validators/auth.validators";

export const rotasUtilizador = Router();

rotasUtilizador.use(autenticar, validarSessao, autorizar("ADMIN"));
rotasUtilizador.get("/", validar({ query: listarUtilizadoresSchema }), controlador.listar);
rotasUtilizador.post("/", validar({ body: registarUtilizadorSchema }), controlador.criar);
rotasUtilizador.get("/:id", validar({ params: idUtilizadorSchema }), controlador.obter);
rotasUtilizador.patch("/:id", validar({ params: idUtilizadorSchema, body: atualizarUtilizadorSchema }), controlador.atualizar);
rotasUtilizador.delete("/:id", validar({ params: idUtilizadorSchema }), controlador.eliminar);
