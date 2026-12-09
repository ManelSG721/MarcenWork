package br.com.marcenwork.seguranca;

import org.springframework.stereotype.Service;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/** PBKDF2-HMAC-SHA256 com salt independente. Formato versionado; nunca guardar senha simples. */
@Service
public class SenhaService {
    private static final int ITERACOES = 600_000;
    private static final int BYTES_SALT = 16;
    private static final int BYTES_HASH = 32;
    private final SecureRandom random = new SecureRandom();

    public String hash(String senha) {
        if (senha == null || senha.length() < 12 || senha.length() > 128)
            throw new IllegalArgumentException("A senha deve ter de 12 a 128 caracteres.");
        byte[] salt = new byte[BYTES_SALT];
        random.nextBytes(salt);
        return "pbkdf2-sha256$"+ITERACOES+"$"+Base64.getEncoder().encodeToString(salt)+"$"
            +Base64.getEncoder().encodeToString(derivar(senha, salt, ITERACOES));
    }

    public boolean confere(String senha, String salvo) {
        if (senha == null || salvo == null || !salvo.startsWith("pbkdf2-sha256$")) return false;
        try {
            String[] partes = salvo.split("\\$");
            if (partes.length != 4) return false;
            int n = Integer.parseInt(partes[1]);
            if (n < 100_000 || n > 1_000_000) return false;
            byte[] salt = Base64.getDecoder().decode(partes[2]);
            byte[] esperado = Base64.getDecoder().decode(partes[3]);
            return salt.length == BYTES_SALT && esperado.length == BYTES_HASH &&
                MessageDigest.isEqual(esperado, derivar(senha, salt, n));
        } catch (Exception e) { return false; }
    }

    private static byte[] derivar(String senha, byte[] salt, int n) {
        PBEKeySpec spec = new PBEKeySpec(senha.toCharArray(), salt, n, BYTES_HASH * 8);
        try { return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(); }
        catch (Exception e) { throw new IllegalStateException("PBKDF2 indisponível.", e); }
        finally { spec.clearPassword(); }
    }
}
