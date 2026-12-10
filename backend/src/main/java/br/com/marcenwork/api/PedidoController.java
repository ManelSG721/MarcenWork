package br.com.marcenwork.api;
import br.com.marcenwork.service.ValidacaoCadastro;
import br.com.marcenwork.service.ReservaEstoque;

import br.com.marcenwork.dto.*;
import br.com.marcenwork.model.*;
import br.com.marcenwork.repository.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {
    private final PedidoRepository pedidos;
    private final ClienteRepository clientes;
    private final UsuarioRepository usuarios;
    private final JdbcTemplate jdbc;
    public PedidoController(PedidoRepository pedidos, ClienteRepository clientes,
                            UsuarioRepository usuarios, JdbcTemplate jdbc) {
        this.pedidos = pedidos; this.clientes = clientes; this.usuarios = usuarios; this.jdbc = jdbc;
    }
    @GetMapping
    public List<PedidoResponse> listar(@RequestParam(required = false) String status) {
        String filtro = status == null ? "" : status.toUpperCase(Locale.ROOT);
        return pedidos.findAll(Sort.by(Sort.Direction.DESC, "idPedido")).stream()
            .filter(p -> filtro.isBlank() || p.getStatus().equals(filtro))
            .map(this::resposta).toList();
    }
    @GetMapping("/{id}")
    public PedidoResponse obter(@PathVariable Integer id) { return resposta(exigir(id)); }

    @PostMapping
    @Transactional
    public ResponseEntity<PedidoResponse> criar(@Valid @RequestBody PedidoRequest request, HttpServletRequest http) {
        Cliente c = clientes.findById(request.idCliente()).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente não encontrado."));
        Usuario u = usuarios.findById((Integer) http.getAttribute("mw.usuarioId")).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
        if (!Boolean.TRUE.equals(u.getAtivo())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Usuário inativo.");
        }
        Pedido p = new Pedido();
        p.setDescricao(request.descricao().strip());
        p.setDataPedido(LocalDate.now());
        verificarPrazo(p.getDataPedido(), request.prazoEntrega());
        p.setPrazoEntrega(request.prazoEntrega());
        p.setStatus("PENDENTE");
        p.setCliente(c);
        p.setUsuario(u);
        p = pedidos.saveAndFlush(p);
        return ResponseEntity.created(URI.create("/api/pedidos/" + p.getIdPedido())).body(resposta(p));
    }

    @PutMapping("/{id}")
    @Transactional
    public PedidoResponse editar(@PathVariable Integer id, @Valid @RequestBody PedidoUpdateRequest request) {
        ReservaEstoque.lock(jdbc);
        Pedido p = exigir(id);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(p.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado ou em entrega não pode ser editado.");
        }
        verificarPrazo(p.getDataPedido(), request.prazoEntrega());
        p.setDescricao(request.descricao().strip());
        p.setPrazoEntrega(request.prazoEntrega());
        return resposta(pedidos.saveAndFlush(p));
    }

    @PatchMapping("/{id}/cancelar")
    @Transactional
    public PedidoResponse cancelar(@PathVariable Integer id, HttpServletRequest http) {
        ReservaEstoque.lock(jdbc);
        Pedido p = exigir(id);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(p.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido concluído ou em entrega não pode ser cancelado.");
        }
        for(Integer item:jdbc.queryForList("SELECT id_item FROM item_pedido WHERE id_pedido=?",Integer.class,id))ReservaEstoque.liberar(jdbc,item,(Integer)http.getAttribute("mw.usuarioId"));
        p.setStatus("CANCELADO");
        return resposta(pedidos.saveAndFlush(p));
    }

    @PatchMapping("/{id}/concluir")
    @Transactional
    public PedidoResponse concluir(@PathVariable Integer id) {
        ReservaEstoque.lock(jdbc);
        Pedido p = exigir(id);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(p.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido já concluído, em transporte ou cancelado.");
        }
        Integer quantidadeItens = jdbc.queryForObject(
            "SELECT count(*) FROM item_pedido WHERE id_pedido = ?", Integer.class, id);
        Integer itensIncompletos = jdbc.queryForObject("""
            SELECT count(*) FROM item_pedido i WHERE i.id_pedido = ? AND
            (SELECT count(*) FROM etapa_producao e
             WHERE e.id_item = i.id_item AND e.status = 'CONCLUIDA'
               AND e.nome_etapa IN ('CORTE','MONTAGEM','ACABAMENTO')) <> 3
            """, Integer.class, id);
        if (quantidadeItens == null || quantidadeItens == 0 || itensIncompletos == null || itensIncompletos > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Conclua Corte, Montagem e Acabamento de todos os itens antes de concluir o pedido.");
        }
        p.setStatus("CONCLUIDO");
        return resposta(pedidos.saveAndFlush(p));
    }

    private Pedido exigir(Integer id) {
        return pedidos.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido não encontrado."));
    }
    private void verificarPrazo(LocalDate registro, LocalDate prazo) {
        if (!ValidacaoCadastro.dataValida(prazo, LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Prazo inválido: informe uma data entre 2000 e cinco anos a partir de hoje.");
        }
        if (prazo.isBefore(registro)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Prazo anterior à data do pedido.");
        }
    }
    private PedidoResponse resposta(Pedido p) {
        return new PedidoResponse(p.getIdPedido(), p.getDescricao(), p.getDataPedido(), p.getPrazoEntrega(),
            p.getStatus(), p.getCliente().getIdCliente(), p.getUsuario().getIdUsuario());
    }
}
