package br.com.marcenwork.dto;
public record ItemResponse(Integer idItem, Integer idPedido, String nome,
    String descricao, String tipoMovel, String caracteristicas) {}
