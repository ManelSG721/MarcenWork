package br.com.marcenwork.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;

/** Produção com rastreabilidade do usuário autenticado. */
@RestController
public class ProducaoController {
    private final JdbcTemplate jdbc;
    public ProducaoController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record PlanejamentoRequest(LocalDate prazoCorte, LocalDate prazoMontagem,
                                      LocalDate prazoAcabamento, Integer idResponsavel) {}
    public record StatusRequest(String status, Integer idUsuario, String observacao) {}

    @GetMapping("/api/itens/{itemId}/etapas")
    public List<Map<String,Object>> listar(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return jdbc.queryForList("""
            SELECT id_etapa AS "idEtapa", id_item AS "idItem", nome_etapa AS "nomeEtapa",
                   status, prazo, data_inicio AS "dataInicio", data_conclusao AS "dataConclusao",
                   id_usuario AS "idUsuario", observacao
            FROM etapa_producao WHERE id_item = ?
            ORDER BY CASE nome_etapa WHEN 'CORTE' THEN 1 WHEN 'MONTAGEM' THEN 2 ELSE 3 END
            """, itemId);
    }

    @PostMapping("/api/itens/{itemId}/etapas/planejar")
    @Transactional
    public List<Map<String,Object>> planejar(@PathVariable Integer itemId, @RequestBody PlanejamentoRequest r, HttpServletRequest request) {
        Integer pedidoId = exigirItem(itemId);
        String pedidoStatus = jdbc.queryForObject("SELECT status FROM pedido WHERE id_pedido = ?", String.class, pedidoId);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(pedidoStatus))
            throw erro(HttpStatus.CONFLICT, "Pedido encerrado não pode ser planejado.");
        if (r == null || r.prazoCorte() == null || r.prazoMontagem() == null || r.prazoAcabamento() == null)
            throw erro(HttpStatus.BAD_REQUEST, "Informe os três prazos.");
        if (r.prazoCorte().isAfter(r.prazoMontagem()) || r.prazoMontagem().isAfter(r.prazoAcabamento()))
            throw erro(HttpStatus.BAD_REQUEST, "Prazos devem seguir Corte → Montagem → Acabamento.");
        Integer responsavel = r.idResponsavel()==null ? (Integer)request.getAttribute("mw.usuarioId") : r.idResponsavel();
        exigirUsuarioAtivo(responsavel);
        if (contar("SELECT count(*) FROM etapa_producao WHERE id_item = ?", itemId) != 0)
            throw erro(HttpStatus.CONFLICT, "Este item já possui etapas de produção.");
        for (var etapa : List.of("CORTE", "MONTAGEM", "ACABAMENTO")) {
            LocalDate prazo = switch (etapa) {
                case "CORTE" -> r.prazoCorte();
                case "MONTAGEM" -> r.prazoMontagem();
                default -> r.prazoAcabamento();
            };
            jdbc.update("""
                INSERT INTO etapa_producao(nome_etapa, status, prazo, id_item, id_usuario)
                VALUES (?, 'PENDENTE', ?, ?, ?)
                """, etapa, prazo, itemId, responsavel);
        }
        return listar(itemId);
    }

    @PatchMapping("/api/etapas/{etapaId}/status")
    @Transactional
    public Map<String,Object> atualizar(@PathVariable Integer etapaId, @RequestBody StatusRequest r, HttpServletRequest request) {
        Map<String,Object> etapa = obterEtapa(etapaId);
        if (r == null || r.status() == null || !Set.of("EM_ANDAMENTO", "CONCLUIDA").contains(r.status()))
            throw erro(HttpStatus.BAD_REQUEST, "Status permitido: EM_ANDAMENTO ou CONCLUIDA.");
        Integer usuarioReal = (Integer)request.getAttribute("mw.usuarioId");
        exigirUsuarioAtivo(usuarioReal);
        Integer itemId = ((Number)etapa.get("id_item")).intValue();
        Integer pedidoId = exigirItem(itemId);
        String pedidoStatus = jdbc.queryForObject("SELECT status FROM pedido WHERE id_pedido = ?", String.class, pedidoId);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(pedidoStatus))
            throw erro(HttpStatus.CONFLICT, "Não é possível alterar um pedido encerrado.");
        String anterior = (String) etapa.get("status");
        if ("CONCLUIDA".equals(anterior) || anterior.equals(r.status()))
            throw erro(HttpStatus.CONFLICT, "Etapa já concluída ou sem alteração de status.");
        if ("PENDENTE".equals(anterior) && !"EM_ANDAMENTO".equals(r.status()))
            throw erro(HttpStatus.CONFLICT, "Inicie a etapa antes de concluí-la.");
        if ("EM_ANDAMENTO".equals(anterior) && !"CONCLUIDA".equals(r.status()))
            throw erro(HttpStatus.CONFLICT, "Transição de status inválida.");
        String nomeEtapa = (String) etapa.get("nome_etapa");
        String anteriorObrigatoria = switch (nomeEtapa) {
            case "MONTAGEM" -> "CORTE";
            case "ACABAMENTO" -> "MONTAGEM";
            default -> null;
        };
        if (anteriorObrigatoria != null && contar("""
                SELECT count(*) FROM etapa_producao
                WHERE id_item = ? AND nome_etapa = ? AND status = 'CONCLUIDA'
                """, itemId, anteriorObrigatoria) != 1)
            throw erro(HttpStatus.CONFLICT, "A etapa anterior precisa estar concluída.");
        String observacao = r.observacao() == null ? null : r.observacao().trim();
        if ("EM_ANDAMENTO".equals(r.status())) {
            jdbc.update("""
                UPDATE etapa_producao SET status = 'EM_ANDAMENTO',
                  data_inicio = CURRENT_DATE, observacao = ? WHERE id_etapa = ?
                """, observacao, etapaId);
            jdbc.update("UPDATE pedido SET status = 'EM_PRODUCAO' WHERE id_pedido = ? AND status = 'PENDENTE'", pedidoId);
        } else {
            jdbc.update("""
                UPDATE etapa_producao SET status = 'CONCLUIDA',
                  data_conclusao = CURRENT_DATE, observacao = ? WHERE id_etapa = ?
                """, observacao, etapaId);
        }
        jdbc.update("""
            INSERT INTO historico_etapa(status_anterior, status_novo, id_etapa, id_usuario)
            VALUES (?, ?, ?, ?)
            """, anterior, r.status(), etapaId, usuarioReal);
        return obterEtapa(etapaId);
    }

    @GetMapping("/api/itens/{itemId}/historico")
    public List<Map<String,Object>> historico(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return jdbc.queryForList("""
            SELECT h.id_historico AS "idHistorico", e.nome_etapa AS "nomeEtapa",
                   h.status_anterior AS "statusAnterior", h.status_novo AS "statusNovo",
                   h.data_alteracao AS "dataAlteracao", u.nome AS "usuario"
            FROM historico_etapa h
            JOIN etapa_producao e ON e.id_etapa = h.id_etapa
            JOIN usuario u ON u.id_usuario = h.id_usuario
            WHERE e.id_item = ? ORDER BY h.data_alteracao, h.id_historico
            """, itemId);
    }

    private Map<String,Object> obterEtapa(Integer id) {
        var dados = jdbc.queryForList("SELECT * FROM etapa_producao WHERE id_etapa = ?", id);
        if (dados.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Etapa não encontrada.");
        return dados.get(0);
    }
    private Integer exigirItem(Integer id) {
        var dados = jdbc.queryForList("SELECT id_pedido FROM item_pedido WHERE id_item = ?", id);
        if (dados.isEmpty()) throw erro(HttpStatus.NOT_FOUND, "Item não encontrado.");
        return ((Number)dados.get(0).get("id_pedido")).intValue();
    }
    private void exigirUsuarioAtivo(Integer id) {
        if (id == null) throw erro(HttpStatus.BAD_REQUEST, "Informe o ID do usuário.");
        if (contar("SELECT count(*) FROM usuario WHERE id_usuario = ? AND ativo = TRUE", id) != 1)
            throw erro(HttpStatus.BAD_REQUEST, "Usuário responsável não encontrado ou inativo.");
    }
    private int contar(String sql, Object... params) {
        return Objects.requireNonNull(jdbc.queryForObject(sql, Integer.class, params));
    }
    private ResponseStatusException erro(HttpStatus codigo, String texto) {
        return new ResponseStatusException(codigo, texto);
    }
}
