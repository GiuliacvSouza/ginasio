import type { Request, Response } from "express";
import { VendusService } from "../integrations/vendus/vendus.service";

const servico = new VendusService();

export const estado = (_req: Request, res: Response): void => {
  res.status(200).json(servico.estado());
};
