package br.com.marcenwork.api;

import br.com.marcenwork.model.Usuario;
import br.com.marcenwork.repository.UsuarioRepository;
import br.com.marcenwork.seguranca.SenhaService;
import br.com.marcenwork.seguranca.SessoesService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.*;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioRepository repo;
    private final SenhaService senhas;
    private final SessoesService sessoes;
    public UsuarioController(UsuarioRepository repo,SenhaService senhas,SessoesService sessoes) {
        this.repo=repo;this.senhas=senhas;this.sessoes=sessoes;
    }
    public record DadosUsuario(@NotBlank String nome,@NotBlank @Email String email,
                               String senha,@NotBlank String perfil,Boolean ativo) {}
    public record MudarAtivo(@NotNull Boolean ativo) {}
    public record UsuarioPublico(Integer idUsuario,String nome,String email,String perfil,boolean ativo) {
        static UsuarioPublico de(Usuario u){return new UsuarioPublico(u.getIdUsuario(),u.getNome(),u.getEmail(),u.getPerfil(),Boolean.TRUE.equals(u.getAtivo()));}
    }
    @GetMapping
    public List<UsuarioPublico> listar() {return repo.findAll().stream().sorted(Comparator.comparing(Usuario::getIdUsuario)).map(UsuarioPublico::de).toList();}
    @GetMapping("/{id}")
    public UsuarioPublico obter(@PathVariable Integer id){return UsuarioPublico.de(exigir(id));}
    @PostMapping
    @Transactional
    public ResponseEntity<UsuarioPublico> criar(@Valid @RequestBody DadosUsuario d) {
        validarPerfil(d.perfil());
        var email=normalizarEmail(d.email());
        if(repo.existsByEmailIgnoreCase(email)) throw erro(HttpStatus.CONFLICT,"Já existe usuário com esse e-mail.");
        String hash=hashValido(d.senha());
        Usuario u=new Usuario();u.setNome(d.nome().trim());u.setEmail(email);u.setSenha(hash);
        u.setPerfil(d.perfil());u.setAtivo(d.ativo()==null || d.ativo());
        u=repo.saveAndFlush(u);
        return ResponseEntity.created(URI.create("/api/usuarios/"+u.getIdUsuario())).body(UsuarioPublico.de(u));
    }
    @PutMapping("/{id}")
    @Transactional
    public UsuarioPublico editar(@PathVariable Integer id,@Valid @RequestBody DadosUsuario d,HttpServletRequest request) {
        Usuario u=exigir(id);validarPerfil(d.perfil());
        var email=normalizarEmail(d.email());
        if(repo.existsByEmailIgnoreCaseAndIdUsuarioNot(email,id))throw erro(HttpStatus.CONFLICT,"E-mail já cadastrado.");
        boolean ativo=d.ativo()==null ? Boolean.TRUE.equals(u.getAtivo()) : d.ativo();
        if(id.equals(request.getAttribute("mw.usuarioId")) && (!ativo||!"ADMINISTRADOR".equals(d.perfil())))
            throw erro(HttpStatus.CONFLICT,"Você não pode inativar ou rebaixar a própria conta administrativa.");
        if(!ativo || !"ADMINISTRADOR".equals(d.perfil())) verificarUltimoAdministrador(u);
        u.setNome(d.nome().trim());u.setEmail(email);u.setPerfil(d.perfil());u.setAtivo(ativo);
        if(d.senha()!=null && !d.senha().isBlank()){u.setSenha(hashValido(d.senha()));sessoes.encerrarUsuario(id);}
        if(!ativo) sessoes.encerrarUsuario(id);
        return UsuarioPublico.de(repo.saveAndFlush(u));
    }
    @PatchMapping("/{id}/ativo")
    @Transactional
    public UsuarioPublico mudar(@PathVariable Integer id,@Valid @RequestBody MudarAtivo d,HttpServletRequest request){
        Usuario u=exigir(id);
        if(!d.ativo() && id.equals(request.getAttribute("mw.usuarioId")))
            throw erro(HttpStatus.CONFLICT,"Não é possível inativar seu próprio usuário.");
        if(!d.ativo())verificarUltimoAdministrador(u);
        u.setAtivo(d.ativo());if(!d.ativo())sessoes.encerrarUsuario(id);
        return UsuarioPublico.de(repo.saveAndFlush(u));
    }
    private Usuario exigir(Integer id){return repo.findById(id).orElseThrow(()->erro(HttpStatus.NOT_FOUND,"Usuário não encontrado."));}
    private void validarPerfil(String perfil){if(!Set.of("ADMINISTRADOR","FUNCIONARIO").contains(perfil))throw erro(HttpStatus.BAD_REQUEST,"Perfil inválido.");}
    private String normalizarEmail(String email){return email.trim().toLowerCase(Locale.ROOT);}
    private String hashValido(String senha){
        try{return senhas.hash(senha);}catch(IllegalArgumentException e){throw erro(HttpStatus.BAD_REQUEST,e.getMessage());}
    }
    private void verificarUltimoAdministrador(Usuario u){
        if("ADMINISTRADOR".equals(u.getPerfil()) && Boolean.TRUE.equals(u.getAtivo()) &&
           repo.countByPerfilAndAtivoTrue("ADMINISTRADOR") <= 1)
            throw erro(HttpStatus.CONFLICT,"É necessário manter ao menos um administrador ativo.");
    }
    private ResponseStatusException erro(HttpStatus code,String msg){return new ResponseStatusException(code,msg);}
}
