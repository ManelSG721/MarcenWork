package br.com.marcenwork.seguranca;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/** Tokens aleatórios de sessão: expiram em 8h, revogáveis e perdidos após reiniciar o backend. */
@Service
public class SessoesService {
    private record Sessao(Integer usuarioId, Instant validade) {}
    private final SecureRandom aleatorio = new SecureRandom();
    private final Map<String, Sessao> sessoes = new ConcurrentHashMap<>();
    public String criar(Integer id) {
        byte[] bytes = new byte[32]; aleatorio.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessoes.put(token, new Sessao(id, Instant.now().plus(8, ChronoUnit.HOURS)));
        return token;
    }
    public Integer identificar(String token) {
        if (token == null || token.isBlank()) return null;
        Sessao sessao = sessoes.get(token);
        if (sessao == null) return null;
        if (!Instant.now().isBefore(sessao.validade())) { sessoes.remove(token); return null; }
        return sessao.usuarioId();
    }
    public void encerrar(String token) { if (token != null) sessoes.remove(token); }
    public void encerrarUsuario(Integer usuarioId) {
        sessoes.entrySet().removeIf(e -> e.getValue().usuarioId().equals(usuarioId));
    }
}
