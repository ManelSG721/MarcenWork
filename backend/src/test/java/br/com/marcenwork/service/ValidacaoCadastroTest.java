package br.com.marcenwork.service;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ValidacaoCadastroTest {
    @Test void datasOperacionais() {
        LocalDate hoje = LocalDate.of(2026, 12, 9);
        assertFalse(ValidacaoCadastro.dataValida(null, hoje));
        assertFalse(ValidacaoCadastro.dataValida(LocalDate.of(1111, 11, 1), hoje));
        assertTrue(ValidacaoCadastro.dataValida(hoje, hoje));
        assertTrue(ValidacaoCadastro.dataValida(hoje.plusYears(5), hoje));
        assertFalse(ValidacaoCadastro.dataValida(hoje.plusYears(5).plusDays(1), hoje));
    }
    @Test void documentosEContatos() {
        assertTrue(ValidacaoCadastro.cpfValido(null));
        assertFalse(ValidacaoCadastro.cpfValido("000.000.000-00"));
        assertFalse(ValidacaoCadastro.cpfValido("12345678900"));
        assertTrue(ValidacaoCadastro.cpfValido("12345678909"));
        assertTrue(ValidacaoCadastro.telefoneValido(null));
        assertFalse(ValidacaoCadastro.telefoneValido("00000000000"));
        assertFalse(ValidacaoCadastro.telefoneValido("81999999999"));
        assertTrue(ValidacaoCadastro.telefoneValido("(81) 91234-5678"));
    }
}
