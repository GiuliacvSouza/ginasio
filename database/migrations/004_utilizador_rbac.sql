ALTER TABLE public.utilizador
    ADD COLUMN perfil varchar(20) NOT NULL DEFAULT 'VISUALIZADOR',
    ADD COLUMN versao_sessao integer NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_utilizador_perfil CHECK (perfil IN ('ADMIN', 'GESTOR', 'VISUALIZADOR')),
    ADD CONSTRAINT ck_utilizador_versao_sessao CHECK (versao_sessao >= 0);
