package br.com.marcenwork.service;

import java.time.LocalDate;

/** Regras de entrada, sem dependência de banco ou framework. */
public final class ValidacaoCadastro {
    private ValidacaoCadastro() {}
    public static final LocalDate DATA_MINIMA = LocalDate.of(2000, 1, 1);
    public static boolean dataValida(LocalDate data, LocalDate hoje) {
        return data != null && !data.isBefore(DATA_MINIMA) && !data.isAfter(hoje.plusYears(5));
    }
    public static boolean cpfValido(String cpf) {
        if (cpf == null || cpf.isBlank()) return true;
        String s = cpf.strip();
        if (!s.matches("[0-9]{11}|[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}")) return false;
        String n = s.replaceAll("[^0-9]", "");
        if (n.chars().distinct().count() == 1) return false;
        for (int pos = 9; pos <= 10; pos++) {
            int soma = 0;
            for (int i = 0; i < pos; i++) soma += (n.charAt(i)-'0') * (pos+1-i);
            int d = (soma * 10) % 11;
            if ((d == 10 ? 0 : d) != n.charAt(pos)-'0') return false;
        }
        return true;
    }
    public static boolean telefoneValido(String telefone) {
        if (telefone == null || telefone.isBlank()) return true;
        String s = telefone.strip();
        if (!s.matches("\\+?[0-9() .-]+")) return false;
        String n = s.replaceAll("[^0-9]", "");
        if (n.length() == 12 || n.length() == 13) {
            if (!n.startsWith("55")) return false;
            n = n.substring(2);
        }
        if (s.startsWith("+") && !s.startsWith("+55")) return false;
        return n.matches("[1-9][0-9](?:[2-5][0-9]{7}|9[0-9]{8})")
            && n.substring(2).chars().distinct().count() > 1;
    }
}
