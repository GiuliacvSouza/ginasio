import { Router } from "express";
import { health, healthBaseDados } from "../controllers/health.controller";

export const rotasSaude = Router();

rotasSaude.get("/", health);
rotasSaude.get("/db", healthBaseDados);
