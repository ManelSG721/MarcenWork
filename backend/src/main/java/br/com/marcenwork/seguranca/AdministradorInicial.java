package br.com.marcenwork.seguranca;

import br.com.marcenwork.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.logging.Logger;

/** Inicializa SOMENTE a senha do usuário de referência, sem recriar nem apagar registros. */
@Component
public class AdministradorInicial implements CommandLineRunner {
    private static final Logger LOG = Logger.getLogger(AdministradorInicial.class.getName());
    private final UsuarioRepository usuarios;
    private final SenhaService senhas;
    @Value("${MW_ADMIN_INITIAL_PASSWORD:}") private String senhaInicial;
    @Value("${MW_TEST_ADMIN_RESET_PASSWORD:}") private String senhaResetTeste;
    private final JdbcTemplate jdbc;
    public AdministradorInicial(UsuarioRepository usuarios, SenhaService senhas, JdbcTemplate jdbc) {
        this.usuarios = usuarios; this.senhas = senhas; this.jdbc=jdbc;
    }
    @Override @Transactional
    public void run(String... args) {
        if(senhaResetTeste!=null && !senhaResetTeste.isBlank()) {
            String banco=jdbc.queryForObject("SELECT current_database()",String.class);
            if(!"marcenwork_test".equals(banco))throw new IllegalStateException("Redefinição bloqueada: somente marcenwork_test.");
            var conta=usuarios.findByEmailIgnoreCase("admin@marcenwork.local").orElseThrow(()->new IllegalStateException("Administrador de teste ausente."));
            if(!"ADMINISTRADOR".equals(conta.getPerfil())||!Boolean.TRUE.equals(conta.getAtivo()))
                throw new IllegalStateException("Redefinição bloqueada: perfil/estado inesperado.");
            conta.setSenha(senhas.hash(senhaResetTeste));usuarios.saveAndFlush(conta);
            senhaResetTeste=null;
            LOG.info("Senha do administrador de teste redefinida; banco confirmado. Reinicie sem a variável de recuperação.");
            return;
        }
        var referencia = usuarios.findByEmailIgnoreCase("admin@marcenwork.local");
        if (referencia.isEmpty()) return;
        var admin = referencia.get();
        if (admin.getSenha() != null && admin.getSenha().startsWith("pbkdf2-sha256$")) return;
        if (!"ADMINISTRADOR".equals(admin.getPerfil())) return;
        if (senhaInicial == null || senhaInicial.isBlank()) {
            LOG.warning("Primeiro acesso: defina MW_ADMIN_INITIAL_PASSWORD (mínimo 12 caracteres) e reinicie."); return;
        }
        admin.setSenha(senhas.hash(senhaInicial));
        admin.setAtivo(true);
        usuarios.saveAndFlush(admin);
        LOG.info("Senha inicial do administrador configurada com hash. Não foi exibida nem registrada.");
    }
}
