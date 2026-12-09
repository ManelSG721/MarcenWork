package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
public record ClienteRequest(@NotBlank @Size(max=120) String nome,
    @Size(max=14) String cpf, @Size(max=20) String telefone,
    @Email @Size(max=120) String email, @Size(max=255) String endereco) {}
