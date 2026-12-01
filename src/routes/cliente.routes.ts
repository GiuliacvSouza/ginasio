import { Router } from "express";
import * as controlador from "../controllers/cliente.controller";
import { autenticar } from "../middleware/auth.middleware";
import { validar } from "../middleware/validate.middleware";
import {
  atualizarClienteSchema,
  criarClienteSchema,
  idClienteSchema,
  listarClientesQuerySchema
} from "../validators/cliente.validators";

export const rotasCliente = Router();

rotasCliente.use(autenticar);

rotasCliente.get("/", validar({ query: listarClientesQuerySchema }), controlador.listar);
rotasCliente.post("/", validar({ body: criarClienteSchema }), controlador.criar);
rotasCliente.get("/:id", validar({ params: idClienteSchema }), controlador.obter);
rotasCliente.patch(
  "/:id",
  validar({ params: idClienteSchema, body: atualizarClienteSchema }),
  controlador.atualizar
);
rotasCliente.delete("/:id", validar({ params: idClienteSchema }), controlador.eliminar);
