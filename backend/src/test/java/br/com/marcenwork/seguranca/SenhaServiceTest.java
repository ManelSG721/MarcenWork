package br.com.marcenwork.seguranca;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SenhaServiceTest {
    private final SenhaService svc = new SenhaService();
    @Test void hashNaoGuardaSenhaPura() {
        String senha = "SenhaDeTesteLonga#2026";
        String hash = svc.hash(senha);
        assertTrue(hash.startsWith("pbkdf2-sha256$"));
        assertNotEquals(senha,hash);
        assertTrue(svc.confere(senha,hash));
        assertFalse(svc.confere("SenhaErrada!1234",hash));
    }
    @Test void saltIndependente() {
        String a=svc.hash("SenhaDeTesteLonga#2026");
        String b=svc.hash("SenhaDeTesteLonga#2026");
        assertNotEquals(a,b);
    }
    @Test void rejeitaMarcadoresLegadosESenhasCurtas() {
        assertFalse(svc.confere("qualquer", "UNUSABLE_RANDOM_antigo"));
        assertThrows(IllegalArgumentException.class,()->svc.hash("curta"));
    }
}
