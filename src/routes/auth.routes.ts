import { Router } from "express";
import { eu, login, logout } from "../controllers/auth.controller";
import { autenticar } from "../middleware/auth.middleware";
import { limiteTentativasLogin } from "../middleware/rate-limit.middleware";
import { validar } from "../middleware/validate.middleware";
import { autenticarSchema } from "../validators/auth.validators";

export const rotasAuth = Router();

rotasAuth.post("/login", validar({ body: autenticarSchema }), limiteTentativasLogin, login);
rotasAuth.post("/logout", logout);
rotasAuth.get("/me", autenticar, eu);
