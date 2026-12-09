package br.com.marcenwork.dto;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
public record MedidaRequest(@NotNull @DecimalMin("0.01") BigDecimal largura,
    @NotNull @DecimalMin("0.01") BigDecimal altura,
    @NotNull @DecimalMin("0.01") BigDecimal profundidade) {}
