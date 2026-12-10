package br.com.marcenwork.api;

import br.com.marcenwork.repository.UsuarioRepository;
import br.com.marcenwork.seguranca.SenhaService;
import br.com.marcenwork.seguranca.SessoesService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AutenticacaoLimiteTest {
    @Test void bloqueiaAposCincoTentativasPorConta() {
        var repo=mock(UsuarioRepository.class);
        when(repo.findByEmailIgnoreCase("teste@example.invalid")).thenReturn(Optional.empty());
        var controller=new AutenticacaoController(repo,mock(SenhaService.class),mock(SessoesService.class));
        var dados=new AutenticacaoController.Credenciais("TESTE@example.invalid","senha-incorreta");
        for(int i=0;i<5;i++) assertEquals(HttpStatus.UNAUTHORIZED,assertThrows(ResponseStatusException.class,()->controller.login(dados)).getStatusCode());
        assertEquals(HttpStatus.TOO_MANY_REQUESTS,assertThrows(ResponseStatusException.class,()->controller.login(dados)).getStatusCode());
    }
}
