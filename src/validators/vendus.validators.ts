import { z } from "zod";

export const idDocumentoVendusSchema = z.object({
  id: z.string().trim().regex(/^[1-9]\d*$/).refine((id) => Number.isSafeInteger(Number(id)))
});
