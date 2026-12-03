import { Router } from "express";
import { health, healthBaseDados } from "../controllers/health.controller";
import { autenticar } from "../middleware/auth.middleware";

export const rotasSaude = Router();

rotasSaude.get("/", health);
rotasSaude.get("/db", autenticar, healthBaseDados);
