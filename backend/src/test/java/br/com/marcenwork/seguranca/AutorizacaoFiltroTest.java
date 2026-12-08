package br.com.marcenwork.seguranca;

import br.com.marcenwork.model.Usuario;
import br.com.marcenwork.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AutorizacaoFiltroTest {
    @Mock
    private SessoesService sessoes;
    @Mock
    private UsuarioRepository usuarios;

    private AutorizacaoFiltro filtro;

    @BeforeEach
    void configurar() {
        filtro = new AutorizacaoFiltro(sessoes, usuarios);
        lenient().when(sessoes.identificar("token")).thenReturn(7);
    }

    @Test
    void funcionarioPodeConsultarRecursosGeraisMasNaoUsuarios() throws Exception {
        autenticarComo("FUNCIONARIO");

        for (String caminho : new String[]{"/api/pedidos", "/api/clientes", "/api/materiais", "/api/relatorios/resumo", "/api/estoque", "/api/estoque/1/movimentacoes"}) {
            Resultado resultado = executar("GET", caminho);
            assertEquals(200, resultado.resposta().getStatus(), caminho);
            assertTrue(resultado.continuou(), caminho);
        }

        Resultado usuariosResult = executar("GET", "/api/usuarios");
        assertEquals(403, usuariosResult.resposta().getStatus());
        assertFalse(usuariosResult.continuou());
    }

    @Test
    void funcionarioSoPodeAlterarStatusOperacionais() throws Exception {
        autenticarComo("FUNCIONARIO");

        for (String caminho : new String[]{"/api/etapas/42/status", "/api/entregas/42/status"}) {
            Resultado resultado = executar("PATCH", caminho);
            assertEquals(200, resultado.resposta().getStatus(), caminho);
            assertTrue(resultado.continuou(), caminho);
        }

        for (var operacao : new String[][]{
                {"POST", "/api/pedidos"},
                {"PATCH", "/api/pedidos/42/cancelar"},
                {"PUT", "/api/materiais/42"},
                {"PATCH", "/api/entregas/42/outro"},
                {"POST", "/api/estoque/1/movimentacoes"},
                {"PUT", "/api/estoque/1/configuracao"},
                {"POST", "/api/pedidos/42/acompanhamento"},
                {"DELETE", "/api/pedidos/42/acompanhamento"}
        }) {
            Resultado resultado = executar(operacao[0], operacao[1]);
            assertEquals(403, resultado.resposta().getStatus(), operacao[1]);
            assertFalse(resultado.continuou(), operacao[1]);
        }
    }

    @Test
    void administradorPodeExecutarOperacoesAdministrativas() throws Exception {
        autenticarComo("ADMINISTRADOR");

        Resultado pedido = executar("POST", "/api/pedidos");
        assertEquals(200, pedido.resposta().getStatus());
        assertTrue(pedido.continuou());

        Resultado usuariosResult = executar("GET", "/api/usuarios");
        assertEquals(200, usuariosResult.resposta().getStatus());
        assertTrue(usuariosResult.continuou());
    }

    @Test
    void consultaPublicaLimitadaAoEndpointExato() throws Exception {
        assertTrue(executar("POST", "/api/acompanhamento/consultar").continuou());
        assertEquals(401, executar("GET", "/api/acompanhamento/consultar").resposta().getStatus());
        assertEquals(401, executar("POST", "/api/pedidos/1/acompanhamento").resposta().getStatus());
    }

    private void autenticarComo(String perfil) {
        Usuario usuario = new Usuario();
        usuario.setIdUsuario(7);
        usuario.setPerfil(perfil);
        usuario.setAtivo(true);
        when(usuarios.findById(7)).thenReturn(Optional.of(usuario));
    }

    private Resultado executar(String metodo, String caminho) throws IOException, jakarta.servlet.ServletException {
        MockHttpServletRequest request = new MockHttpServletRequest(metodo, caminho);
        request.addHeader("Authorization", "Bearer token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicBoolean continuou = new AtomicBoolean();
        FilterChain chain = (req, res) -> continuou.set(true);
        filtro.doFilterInternal(request, response, chain);
        return new Resultado(response, continuou.get());
    }

    private record Resultado(MockHttpServletResponse resposta, boolean continuou) {}
}
