package br.com.marcenwork.seguranca;

import br.com.marcenwork.model.Usuario;
import br.com.marcenwork.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;

/** Proteção do lado do servidor. Ocultar botões no JS nunca substitui esta verificação. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class AutorizacaoFiltro extends OncePerRequestFilter {
    private final SessoesService sessoes;
    private final UsuarioRepository usuarios;
    @Value("${MW_ALLOWED_ORIGINS:http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:5501,http://localhost:5501}")
    private String origens = "http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:5501,http://localhost:5501";
    public AutorizacaoFiltro(SessoesService sessoes, UsuarioRepository usuarios) {
        this.sessoes = sessoes; this.usuarios = usuarios;
    }
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String caminho = request.getRequestURI();
        if (!caminho.startsWith("/api/")) { chain.doFilter(request,response); return; }
        String origem = request.getHeader("Origin");
        if (origem != null && java.util.Arrays.asList(origens.split(",")).contains(origem)) {
            response.setHeader("Access-Control-Allow-Origin",origem);
            response.setHeader("Vary","Origin");
            response.setHeader("Access-Control-Allow-Headers","Authorization, Content-Type");
            response.setHeader("Access-Control-Allow-Methods","GET, POST, PUT, PATCH, DELETE, OPTIONS");
            response.setHeader("Access-Control-Max-Age","3600");
        }
        response.setHeader("Cache-Control","no-store");
        response.setHeader("X-Content-Type-Options","nosniff");
        if ("OPTIONS".equals(request.getMethod())) { response.setStatus(204); return; }
        if (("/api/health".equals(caminho) && "GET".equals(request.getMethod())) ||
            (("/api/auth/login".equals(caminho) || "/api/acompanhamento/consultar".equals(caminho)) && "POST".equals(request.getMethod()))) {
            chain.doFilter(request,response); return;
        }
        String header = request.getHeader("Authorization");
        String token = header != null && header.startsWith("Bearer ") ? header.substring(7) : null;
        Integer id = sessoes.identificar(token);
        Usuario usuario = id == null ? null : usuarios.findById(id).orElse(null);
        if (usuario == null || !Boolean.TRUE.equals(usuario.getAtivo())) {
            negar(response,401,"Sessão expirada ou acesso não autenticado. Faça login."); return;
        }
        request.setAttribute("mw.usuarioId",usuario.getIdUsuario());
        request.setAttribute("mw.perfil",usuario.getPerfil());
        if (!"GET".equals(request.getMethod()) && !"HEAD".equals(request.getMethod())) {
            boolean usuarioAdmin = "ADMINISTRADOR".equals(usuario.getPerfil());
            // Funcionário: apenas atualizar o andamento da produção e do transporte.
            boolean alteracaoOperacional = "PATCH".equals(request.getMethod()) &&
                (caminho.matches("/api/etapas/[0-9]+/status") || caminho.matches("/api/entregas/[0-9]+/status"));
            if (!usuarioAdmin && !alteracaoOperacional && !"/api/auth/logout".equals(caminho)) {
                negar(response,403,"Operação restrita ao administrador."); return;
            }
        }
        if (caminho.startsWith("/api/usuarios") && !"ADMINISTRADOR".equals(usuario.getPerfil())) {
            negar(response,403,"Gerenciamento de usuários restrito ao administrador."); return;
        }
        chain.doFilter(request,response);
    }
    private static void negar(HttpServletResponse response,int status,String mensagem) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"erro\":\""+mensagem+"\"}");
    }
}
