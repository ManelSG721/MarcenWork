-- Registros anteriores permanecem como transporte próprio.
ALTER TABLE entrega ADD COLUMN modalidade_transporte VARCHAR(20) NOT NULL DEFAULT 'PROPRIO',
    ADD COLUMN transportadora VARCHAR(150),
    ADD COLUMN contato_transportadora VARCHAR(150),
    ADD COLUMN codigo_rastreio VARCHAR(100),
    ADD CONSTRAINT ck_entrega_modalidade CHECK (modalidade_transporte IN ('PROPRIO','TERCEIRIZADO')),
    ADD CONSTRAINT ck_entrega_transportadora CHECK (modalidade_transporte <> 'TERCEIRIZADO' OR (transportadora IS NOT NULL AND btrim(transportadora) <> ''));
