ALTER TABLE public.fatura
    ADD COLUMN simulada boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT ck_fatura_simulada_documento CHECK (
        NOT simulada OR (
            vendus_documento_id IS NOT NULL AND vendus_documento_id ~ '^MOCK-[A-Za-z0-9_-]{1,64}$'
        )
    );
