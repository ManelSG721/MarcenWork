-- Usuário apenas para VÍNCULO de pedidos nos testes locais.
-- A coluna senha contem marcador aleatorio inutilizavel; autenticacao NAO foi implementada.
-- NÃO existe autenticação nesta etapa; não exponha a API à internet.
INSERT INTO usuario (nome, email, senha, perfil, ativo)
VALUES ('Administrador de referência', 'admin@marcenwork.local', 'UNUSABLE_RANDOM_ca078debf26033ddf8d3486c699dda3d0cc7a1eb07145447ef443750a9373a21', 'ADMINISTRADOR', TRUE);
