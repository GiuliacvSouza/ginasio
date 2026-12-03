import { Router } from "express";
import { bootstrap, eu, login, logout, verificarBootstrap } from "../controllers/auth.controller";
import { autenticar, validarSessao } from "../middleware/auth.middleware";
import { limiteTentativasLogin } from "../middleware/rate-limit.middleware";
import { validar } from "../middleware/validate.middleware";
import { autenticarSchema } from "../validators/auth.validators";

export const rotasAuth = Router();

rotasAuth.post("/login", validar({ body: autenticarSchema }), limiteTentativasLogin, login);
rotasAuth.post("/logout", (req, res, next) => {
  if (req.header("Authorization")) autenticar(req, res, next);
  else next();
}, logout);
rotasAuth.get("/me", autenticar, validarSessao, eu);
rotasAuth.post("/bootstrap-admin", verificarBootstrap, validar({ body: autenticarSchema }), bootstrap);
