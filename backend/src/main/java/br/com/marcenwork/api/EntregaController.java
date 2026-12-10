package br.com.marcenwork.api;
import br.com.marcenwork.service.ValidacaoCadastro;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;

/** Gestão manual da entrega: sem GPS, roteirização ou integração externa. */
@RestController
public class EntregaController {
    private final JdbcTemplate jdbc;
    public EntregaController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record NovaEntrega(String enderecoEntrega, LocalDate dataPrevista,
                              String responsavelTransporte, String veiculo, String observacao,
                              String modalidadeTransporte, String transportadora, String contatoTransportadora, String codigoRastreio) {}
    public record MudancaStatus(String status, String observacao) {}

    @GetMapping("/api/entregas")
    public List<Map<String,Object>> listar() {
        return jdbc.queryForList("""
            SELECT id_entrega AS "idEntrega", id_pedido AS "idPedido", endereco_entrega AS "enderecoEntrega",
                   data_prevista AS "dataPrevista", data_entrega AS "dataEntrega", status,
                   responsavel_transporte AS "responsavelTransporte", veiculo, observacao,
                   modalidade_transporte AS "modalidadeTransporte", transportadora,
                   contato_transportadora AS "contatoTransportadora", codigo_rastreio AS "codigoRastreio"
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
    public Map<String,Object> criar(@PathVariable Integer pedidoId, @RequestBody NovaEntrega r, HttpServletRequest request) {
        var pedidos = jdbc.queryForList("SELECT status FROM pedido WHERE id_pedido=? FOR UPDATE",pedidoId);
        if(pedidos.isEmpty()) throw erro(HttpStatus.NOT_FOUND,"Pedido não encontrado.");
        String pedidoStatus = (String) pedidos.get(0).get("status");
        if (!"CONCLUIDO".equals(pedidoStatus))
            throw erro(HttpStatus.CONFLICT, "Conclua a produção do pedido antes de cadastrar a entrega.");
        if (r == null || r.enderecoEntrega() == null || r.enderecoEntrega().isBlank())
            throw erro(HttpStatus.BAD_REQUEST, "Endereço de entrega é obrigatório.");
        if (r.enderecoEntrega().trim().length() > 255)
            throw erro(HttpStatus.BAD_REQUEST, "Endereço deve ter até 255 caracteres.");
        if (r.dataPrevista() != null && (!ValidacaoCadastro.dataValida(r.dataPrevista(), LocalDate.now()) || r.dataPrevista().isBefore(LocalDate.now())))
            throw erro(HttpStatus.BAD_REQUEST, "Data prevista inválida: informe hoje ou uma data futura de até cinco anos.");
        var existentes = jdbc.queryForList("SELECT * FROM entrega WHERE id_pedido=? FOR UPDATE",pedidoId);
        if (!existentes.isEmpty() && !"CANCELADA".equals(existentes.get(0).get("status")))
            throw erro(HttpStatus.CONFLICT, "Pedido já possui uma entrega ativa.");
        String modalidade = r.modalidadeTransporte() == null ? "PROPRIO" : r.modalidadeTransporte();
        if (!Set.of("PROPRIO", "TERCEIRIZADO").contains(modalidade))
            throw erro(HttpStatus.BAD_REQUEST, "Modalidade de transporte inválida.");
        boolean terceiro = modalidade.equals("TERCEIRIZADO");
        String responsavel = texto(r.responsavelTransporte(), 120);
        String veiculo = texto(r.veiculo(), 100);
        String empresa = texto(r.transportadora(), 150);
        String contato = texto(r.contatoTransportadora(), 150);
        String rastreio = texto(r.codigoRastreio(), 100);
        if (terceiro ? empresa == null : responsavel == null)
            throw erro(HttpStatus.BAD_REQUEST, terceiro ? "Informe a transportadora." : "Informe o responsável pelo transporte.");
        if (!existentes.isEmpty()) {
            if(r.dataPrevista()==null) throw erro(HttpStatus.BAD_REQUEST,"Informe a nova data prevista.");
            Integer id = ((Number)existentes.get(0).get("id_entrega")).intValue();
            jdbc.update("""
                UPDATE entrega SET endereco_entrega=?,data_prevista=?,data_entrega=NULL,responsavel_transporte=?,
                veiculo=?,observacao=?,status='PENDENTE',modalidade_transporte=?,transportadora=?,contato_transportadora=?,codigo_rastreio=?
                WHERE id_entrega=?
                """, r.enderecoEntrega().trim(),r.dataPrevista(),terceiro?null:responsavel,terceiro?null:veiculo,
                r.observacao(),modalidade,terceiro?empresa:null,terceiro?contato:null,terceiro?rastreio:null,id);
            jdbc.update("""
                INSERT INTO historico_entrega(id_entrega,status_anterior,status_novo,observacao,id_usuario)
                VALUES (?,'CANCELADA','PENDENTE',?,?)
                """,id,"Reagendamento. Previsão anterior: "+existentes.get(0).get("data_prevista")+"; nova previsão: "+r.dataPrevista(),request.getAttribute("mw.usuarioId"));
            return obter(id);
        }
        Integer id = jdbc.queryForObject("""
            INSERT INTO entrega(id_pedido, endereco_entrega, data_prevista, responsavel_transporte,
                                veiculo, observacao, status, modalidade_transporte, transportadora, contato_transportadora, codigo_rastreio)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDENTE', ?, ?, ?, ?) RETURNING id_entrega
            """, Integer.class, pedidoId, r.enderecoEntrega().trim(), r.dataPrevista(),
                terceiro ? null : responsavel, terceiro ? null : veiculo, r.observacao(), modalidade,
                terceiro ? empresa : null, terceiro ? contato : null, terceiro ? rastreio : null);
        jdbc.update("""
            INSERT INTO historico_entrega(id_entrega, status_anterior, status_novo, observacao, id_usuario)
            VALUES (?, 'NAO_REGISTRADO', 'PENDENTE', 'Entrega cadastrada.', ?)
            """, id, request.getAttribute("mw.usuarioId"));
        return obter(id);
    }

    @GetMapping("/api/entregas/{id}/historico")
    public List<Map<String,Object>> historico(@PathVariable Integer id) {
        obter(id);
        return jdbc.queryForList("""
            SELECT h.id_historico_entrega AS "idHistoricoEntrega", h.id_entrega AS "idEntrega",
                   h.status_anterior AS "statusAnterior", h.status_novo AS "statusNovo",
                   h.data_alteracao AS "dataAlteracao", h.observacao,
                   u.nome AS "usuario"
            FROM historico_entrega h
            LEFT JOIN usuario u ON u.id_usuario = h.id_usuario
            WHERE h.id_entrega = ? ORDER BY h.data_alteracao, h.id_historico_entrega
            """, id);
    }

    @PatchMapping("/api/entregas/{id}/status")
    @Transactional
    public Map<String,Object> status(@PathVariable Integer id, @RequestBody MudancaStatus r, HttpServletRequest request) {
        // Ordem dos bloqueios: pedido antes da entrega, inclusive no reagendamento.
        var vinculo=jdbc.queryForList("SELECT id_pedido FROM entrega WHERE id_entrega=?",id);
        if(vinculo.isEmpty()) throw erro(HttpStatus.NOT_FOUND,"Entrega não encontrada.");
        jdbc.queryForList("SELECT id_pedido FROM pedido WHERE id_pedido=? FOR UPDATE",vinculo.get(0).get("id_pedido"));
        var registros = jdbc.queryForList("SELECT * FROM entrega WHERE id_entrega = ? FOR UPDATE", id);
        if (registros.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Entrega não encontrada.");
        Map<String,Object> entrega = registros.get(0);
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
        if ("AGENDADA".equals(novo)) {
            LocalDate prevista = jdbc.queryForObject("SELECT data_prevista FROM entrega WHERE id_entrega=?", LocalDate.class, id);
            if (!ValidacaoCadastro.dataValida(prevista, LocalDate.now()) || prevista.isBefore(LocalDate.now()))
                throw erro(HttpStatus.BAD_REQUEST, "Não é possível agendar uma entrega com data prevista inválida ou passada.");
        }
        jdbc.update("""
            UPDATE entrega SET status = ?, data_entrega = ?, observacao = ? WHERE id_entrega = ?
            """, novo, "ENTREGUE".equals(novo) ? LocalDate.now() : entrega.get("data_entrega"),
                r.observacao() == null ? entrega.get("observacao") : r.observacao().trim(), id);
        // A situacao do pedido acompanha o transporte, na mesma transacao.
        // CONCLUIDO significa fabricacao concluida/pronto para entrega nesta versao.
        Integer pedidoId = ((Number) entrega.get("id_pedido")).intValue();
        if ("ENTREGUE".equals(novo)) {
            jdbc.update("UPDATE pedido SET status = 'ENTREGUE' WHERE id_pedido = ?", pedidoId);
        } else if ("EM_TRANSPORTE".equals(novo) || "PROBLEMA_NA_ENTREGA".equals(novo)) {
            jdbc.update("UPDATE pedido SET status = 'EM_TRANSPORTE' WHERE id_pedido = ?", pedidoId);
        } else if ("CANCELADA".equals(novo)) {
            // Cancelar a entrega nao cancela a fabricacao ja finalizada.
            jdbc.update("UPDATE pedido SET status = 'CONCLUIDO' WHERE id_pedido = ?", pedidoId);
        }
        jdbc.update("""
            INSERT INTO historico_entrega (id_entrega, status_anterior, status_novo, observacao, id_usuario)
            VALUES (?, ?, ?, ?, ?)
            """, id, atual, novo, r.observacao() == null ? null : r.observacao().trim(),
                request.getAttribute("mw.usuarioId"));
        return obter(id);
    }
    private String texto(String valor, int limite) {
        if (valor == null || valor.isBlank()) return null;
        String limpo = valor.trim();
        if (limpo.length() > limite) throw erro(HttpStatus.BAD_REQUEST, "Campo de transporte excede " + limite + " caracteres.");
        return limpo;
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
