package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
public record ItemRequest(@NotBlank @Size(max=120) String nome,
    String descricao, @NotBlank @Size(max=80) String tipoMovel, String caracteristicas) {}
