package br.com.marcenwork.dto;
import java.time.LocalDate;
public record PedidoResponse(Integer idPedido, String descricao, LocalDate dataPedido,
    LocalDate prazoEntrega, String status, Integer idCliente, Integer idUsuario) {}
