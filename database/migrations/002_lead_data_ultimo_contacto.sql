ALTER TABLE public.lead
    ADD COLUMN IF NOT EXISTS data_ultimo_contacto timestamptz;

CREATE INDEX IF NOT EXISTS idx_lead_contacto_pendente
    ON public.lead (estado, data_ultimo_contacto);
