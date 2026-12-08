package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
public record PedidoRequest(@NotBlank String descricao, @NotNull LocalDate prazoEntrega,
    @NotNull @Positive Integer idCliente, @NotNull @Positive Integer idUsuario) {}
