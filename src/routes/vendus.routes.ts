import { Router } from "express";
import { estado } from "../controllers/vendus.controller";
import { autenticar } from "../middleware/auth.middleware";

export const rotasVendus = Router();

rotasVendus.use(autenticar);
rotasVendus.get("/estado", estado);
