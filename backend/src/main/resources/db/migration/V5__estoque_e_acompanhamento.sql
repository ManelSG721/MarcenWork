-- Migração aditiva: não altera dados históricos nem presume saldo de estoque.
ALTER TABLE material ADD COLUMN estoque_minimo NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0);
ALTER TABLE material ADD COLUMN largura_mm NUMERIC(12,3) CHECK (largura_mm > 0);
ALTER TABLE material ADD COLUMN espessura_mm NUMERIC(12,3) CHECK (espessura_mm > 0);
CREATE TABLE movimentacao_estoque (
 id_movimentacao BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 id_material INTEGER NOT NULL REFERENCES material(id_material) ON DELETE RESTRICT,
 tipo VARCHAR(7) NOT NULL CHECK (tipo IN ('ENTRADA','SAIDA')),
 quantidade NUMERIC(12,3) NOT NULL CHECK (quantidade > 0),
 motivo VARCHAR(255) NOT NULL CHECK (length(trim(motivo)) > 0),
 id_pedido INTEGER REFERENCES pedido(id_pedido) ON DELETE RESTRICT,
 id_usuario INTEGER NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
 data_movimentacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_mov_estoque_material ON movimentacao_estoque(id_material,id_movimentacao);
CREATE INDEX idx_mov_estoque_pedido ON movimentacao_estoque(id_pedido);
-- Uma unidade não pode mudar depois de movimentações ou estimativas registradas.
CREATE FUNCTION mw_proteger_unidade_material() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.unidade_medida IS DISTINCT FROM OLD.unidade_medida AND
 (EXISTS (SELECT 1 FROM movimentacao_estoque WHERE id_material=OLD.id_material) OR
  EXISTS (SELECT 1 FROM item_material WHERE id_material=OLD.id_material)) THEN
  RAISE EXCEPTION 'Unidade vinculada a registros existentes' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER mw_material_unidade BEFORE UPDATE OF unidade_medida ON material
 FOR EACH ROW EXECUTE FUNCTION mw_proteger_unidade_material();
CREATE TABLE acesso_acompanhamento (
 id_pedido INTEGER PRIMARY KEY REFERENCES pedido(id_pedido) ON DELETE CASCADE,
 token_hash VARCHAR(64) NOT NULL UNIQUE,
 expira_em TIMESTAMPTZ NOT NULL,
 criado_por INTEGER NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT
);

-- Observação por evento de produção, sem reconstruir eventos passados.
ALTER TABLE historico_etapa ADD COLUMN observacao TEXT;
