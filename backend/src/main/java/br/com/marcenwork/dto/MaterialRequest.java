package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
public record MaterialRequest(@NotBlank @Size(max=100) String nome,
    @NotBlank @Size(max=50) String tipo, @NotBlank @Size(max=20) String unidadeMedida) {}
