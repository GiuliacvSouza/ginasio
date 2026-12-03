CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_email_lower
    ON public.lead (lower(email));
