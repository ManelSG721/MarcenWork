package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
public record PedidoUpdateRequest(@NotBlank String descricao, @NotNull LocalDate prazoEntrega) {}
