package br.com.marcenwork.api;
import br.com.marcenwork.service.ValidacaoCadastro;

import br.com.marcenwork.dto.*;
import br.com.marcenwork.model.Cliente;
import br.com.marcenwork.repository.ClienteRepository;
import br.com.marcenwork.repository.PedidoRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.*;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {
    private final ClienteRepository clientes;
    private final PedidoRepository pedidos;
    public ClienteController(ClienteRepository clientes, PedidoRepository pedidos) {
        this.clientes = clientes;
        this.pedidos = pedidos;
    }

    @GetMapping
    public List<ClienteResponse> listar(@RequestParam(defaultValue = "") String busca) {
        String pesquisa = busca.strip().toLowerCase(Locale.ROOT);
        return clientes.findAll(Sort.by("nome")).stream()
                .filter(c -> pesquisa.isBlank() || c.getNome().toLowerCase(Locale.ROOT).contains(pesquisa))
                .map(this::resposta).toList();
    }

    @GetMapping("/{id}")
    public ClienteResponse obter(@PathVariable Integer id) { return resposta(exigir(id)); }

    @PostMapping
    @Transactional
    public ResponseEntity<ClienteResponse> criar(@Valid @RequestBody ClienteRequest request) {
        Cliente c = new Cliente();
        preencher(c, request);
        c = clientes.saveAndFlush(c);
        return ResponseEntity.created(URI.create("/api/clientes/" + c.getIdCliente())).body(resposta(c));
    }

    @PutMapping("/{id}")
    @Transactional
    public ClienteResponse editar(@PathVariable Integer id, @Valid @RequestBody ClienteRequest request) {
        Cliente c = exigir(id);
        preencher(c, request);
        return resposta(clientes.saveAndFlush(c));
    }

    @DeleteMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Integer id) {
        Cliente c = exigir(id);
        if (pedidos.existsByCliente_IdCliente(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cliente possui pedidos vinculados e não pode ser excluído.");
        }
        clientes.delete(c);
    }

    private Cliente exigir(Integer id) {
        return clientes.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente não encontrado."));
    }
    private void preencher(Cliente c, ClienteRequest request) {
        if (!ValidacaoCadastro.cpfValido(request.cpf()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CPF inválido. Confira os dígitos verificadores.");
        if (!ValidacaoCadastro.telefoneValido(request.telefone()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Telefone inválido. Informe DDD e número brasileiro válido.");
        c.setNome(request.nome().strip());
        c.setCpf(normalizar(request.cpf()));
        c.setTelefone(normalizar(request.telefone()));
        c.setEmail(normalizar(request.email()));
        c.setEndereco(normalizar(request.endereco()));
    }
    private String normalizar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.strip();
    }
    private ClienteResponse resposta(Cliente c) {
        return new ClienteResponse(c.getIdCliente(), c.getNome(), c.getCpf(), c.getTelefone(), c.getEmail(), c.getEndereco());
    }
}
