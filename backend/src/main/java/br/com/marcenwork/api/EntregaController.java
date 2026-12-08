package br.com.marcenwork.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.*;

/** Gestão manual da entrega: sem GPS, roteirização ou integração externa. */
@RestController
public class EntregaController {
    private final JdbcTemplate jdbc;
    public EntregaController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record NovaEntrega(String enderecoEntrega, LocalDate dataPrevista,
                              String responsavelTransporte, String veiculo, String observacao) {}
    public record MudancaStatus(String status, String observacao) {}

    @GetMapping("/api/entregas")
    public List<Map<String,Object>> listar() {
        return jdbc.queryForList("""
            SELECT id_entrega AS "idEntrega", id_pedido AS "idPedido", endereco_entrega AS "enderecoEntrega",
                   data_prevista AS "dataPrevista", data_entrega AS "dataEntrega", status,
                   responsavel_transporte AS "responsavelTransporte", veiculo, observacao
            FROM entrega ORDER BY id_entrega DESC
            """);
    }
    @GetMapping("/api/entregas/{id}")
    public Map<String,Object> obter(@PathVariable Integer id) {
        var dados = jdbc.queryForList("SELECT * FROM entrega WHERE id_entrega = ?", id);
        if (dados.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Entrega não encontrada.");
        return dados.get(0);
    }
    @GetMapping("/api/pedidos/{pedidoId}/entrega")
    public Map<String,Object> porPedido(@PathVariable Integer pedidoId) {
        exigirPedido(pedidoId);
        var dados = jdbc.queryForList("SELECT * FROM entrega WHERE id_pedido = ?", pedidoId);
        if (dados.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Pedido ainda sem entrega.");
        return dados.get(0);
    }
    @PostMapping("/api/pedidos/{pedidoId}/entrega")
    @Transactional
    public Map<String,Object> criar(@PathVariable Integer pedidoId, @RequestBody NovaEntrega r) {
        String pedidoStatus = exigirPedido(pedidoId);
        if (!"CONCLUIDO".equals(pedidoStatus))
            throw erro(HttpStatus.CONFLICT, "Conclua a produção do pedido antes de cadastrar a entrega.");
        if (r == null || r.enderecoEntrega() == null || r.enderecoEntrega().isBlank())
            throw erro(HttpStatus.BAD_REQUEST, "Endereço de entrega é obrigatório.");
        if (r.enderecoEntrega().trim().length() > 255)
            throw erro(HttpStatus.BAD_REQUEST, "Endereço deve ter até 255 caracteres.");
        if (contar("SELECT count(*) FROM entrega WHERE id_pedido = ?", pedidoId) != 0)
            throw erro(HttpStatus.CONFLICT, "Pedido já possui uma entrega.");
        Integer id = jdbc.queryForObject("""
            INSERT INTO entrega(id_pedido, endereco_entrega, data_prevista, responsavel_transporte,
                                veiculo, observacao, status)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDENTE') RETURNING id_entrega
            """, Integer.class, pedidoId, r.enderecoEntrega().trim(), r.dataPrevista(),
                r.responsavelTransporte(), r.veiculo(), r.observacao());
        return obter(id);
    }

    @PatchMapping("/api/entregas/{id}/status")
    @Transactional
    public Map<String,Object> status(@PathVariable Integer id, @RequestBody MudancaStatus r) {
        Map<String,Object> entrega = obter(id);
        String atual = (String) entrega.get("status");
        String novo = r == null ? null : r.status();
        if (novo == null) throw erro(HttpStatus.BAD_REQUEST, "Informe o status da entrega.");
        boolean permitido = switch (atual) {
            case "PENDENTE" -> Set.of("AGENDADA", "CANCELADA").contains(novo);
            case "AGENDADA" -> Set.of("EM_TRANSPORTE", "CANCELADA").contains(novo);
            case "EM_TRANSPORTE" -> Set.of("ENTREGUE", "PROBLEMA_NA_ENTREGA").contains(novo);
            case "PROBLEMA_NA_ENTREGA" -> Set.of("EM_TRANSPORTE", "CANCELADA").contains(novo);
            default -> false;
        };
        if (!permitido) throw erro(HttpStatus.CONFLICT, "Transição de entrega inválida: " + atual + " → " + novo);
        if ("AGENDADA".equals(novo) && entrega.get("data_prevista") == null)
            throw erro(HttpStatus.CONFLICT, "Informe a data prevista antes de agendar.");
        jdbc.update("""
            UPDATE entrega SET status = ?, data_entrega = ?, observacao = ? WHERE id_entrega = ?
            """, novo, "ENTREGUE".equals(novo) ? LocalDate.now() : entrega.get("data_entrega"),
                r.observacao() == null ? entrega.get("observacao") : r.observacao().trim(), id);
        return obter(id);
    }
    private String exigirPedido(Integer id) {
        var dados = jdbc.queryForList("SELECT status FROM pedido WHERE id_pedido = ?", id);
        if (dados.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Pedido não encontrado.");
        return (String) dados.get(0).get("status");
    }
    private int contar(String sql, Object... p) {
        return Objects.requireNonNull(jdbc.queryForObject(sql, Integer.class, p));
    }
    private ResponseStatusException erro(HttpStatus code, String msg) { return new ResponseStatusException(code,msg); }
}
