package br.com.marcenwork.api;

import br.com.marcenwork.model.Usuario;
import br.com.marcenwork.repository.UsuarioRepository;
import br.com.marcenwork.seguranca.SenhaService;
import br.com.marcenwork.seguranca.SessoesService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AutenticacaoController {
    private final UsuarioRepository usuarios;
    private final SenhaService senhas;
    private final SessoesService sessoes;
    private final Map<String,Integer> tentativas = new java.util.HashMap<>();
    private long inicioJanela = System.nanoTime();
    private int totalTentativas;
    private static final java.util.logging.Logger LOG = java.util.logging.Logger.getLogger(AutenticacaoController.class.getName());
    private synchronized void limitar(String email) {
        long agora=System.nanoTime();
        if(agora-inicioJanela>=java.util.concurrent.TimeUnit.MINUTES.toNanos(15)) {
            inicioJanela=agora;totalTentativas=0;tentativas.clear();
        }
        if(totalTentativas>=100 || tentativas.getOrDefault(email,0)>=5)
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Muitas tentativas de login. Tente novamente mais tarde.");
        totalTentativas++;tentativas.merge(email,1,Integer::sum);
    }
    private synchronized void liberar(String email){tentativas.remove(email);}

    public AutenticacaoController(UsuarioRepository usuarios, SenhaService senhas, SessoesService sessoes) {
        this.usuarios=usuarios; this.senhas=senhas; this.sessoes=sessoes;
    }
    public record Credenciais(String email, String senha) {}
    public record UsuarioPublico(Integer idUsuario, String nome, String email, String perfil, boolean ativo) {
        public static UsuarioPublico de(Usuario u) {return new UsuarioPublico(u.getIdUsuario(),u.getNome(),u.getEmail(),u.getPerfil(),Boolean.TRUE.equals(u.getAtivo()));}
    }
    @PostMapping("/login")
    public Map<String,Object> login(@RequestBody Credenciais dados) {
        if(dados==null || dados.email()==null || dados.senha()==null || dados.email().length()>254 || dados.senha().length()>128)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Credenciais inválidas.");
        String email=dados.email().trim().toLowerCase(java.util.Locale.ROOT);
        limitar(email);
        var registro=usuarios.findByEmailIgnoreCase(email);
        Usuario u=registro.orElse(null);
        if(u==null || !Boolean.TRUE.equals(u.getAtivo()) || !senhas.confere(dados.senha(),u.getSenha()))
            { LOG.warning("Tentativa de autenticação recusada."); throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"E-mail ou senha inválidos."); }
        liberar(email);
        return Map.of("token",sessoes.criar(u.getIdUsuario()),"usuario",UsuarioPublico.de(u));
    }
    @GetMapping("/me")
    public UsuarioPublico me(HttpServletRequest req) {
        Integer id=(Integer)req.getAttribute("mw.usuarioId");
        return UsuarioPublico.de(usuarios.findById(id).orElseThrow());
    }
    @PostMapping("/logout")
    public void sair(HttpServletRequest req) {
        String header=req.getHeader("Authorization");
        if(header!=null && header.startsWith("Bearer ")) sessoes.encerrar(header.substring(7));
    }
}
