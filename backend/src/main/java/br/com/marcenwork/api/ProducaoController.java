package br.com.marcenwork.api;
import br.com.marcenwork.service.ValidacaoCadastro;
import br.com.marcenwork.service.ReservaEstoque;
import br.com.marcenwork.service.ConclusaoProducao;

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
                                      LocalDate prazoAcabamento, Integer idResponsavel,
                                      Integer responsavelCorte, Integer responsavelMontagem, Integer responsavelAcabamento) {}
    public record StatusRequest(String status, Integer idUsuario, String observacao, Boolean retiradaConfirmada) {}

    @GetMapping("/api/itens/{itemId}/etapas")
    public List<Map<String,Object>> listar(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return jdbc.queryForList("""
            SELECT e.id_etapa AS "idEtapa", e.id_item AS "idItem", e.nome_etapa AS "nomeEtapa",
                   e.status, e.prazo, e.data_inicio AS "dataInicio", e.data_conclusao AS "dataConclusao",
                   e.id_usuario AS "idUsuario", e.observacao,u.nome AS responsavel,
                   (e.status<>'CONCLUIDA' AND e.prazo<CURRENT_DATE) AS atrasada
            FROM etapa_producao e LEFT JOIN usuario u ON u.id_usuario=e.id_usuario WHERE e.id_item = ?
            ORDER BY CASE e.nome_etapa WHEN 'CORTE' THEN 1 WHEN 'MONTAGEM' THEN 2 ELSE 3 END
            """, itemId);
    }

    @PostMapping("/api/itens/{itemId}/etapas/planejar")
    @Transactional
    public List<Map<String,Object>> planejar(@PathVariable Integer itemId, @RequestBody PlanejamentoRequest r, HttpServletRequest request) {
        ReservaEstoque.lock(jdbc);
        Integer pedidoId = exigirItem(itemId);
        String pedidoStatus = jdbc.queryForObject("SELECT status FROM pedido WHERE id_pedido = ?", String.class, pedidoId);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(pedidoStatus))
            throw erro(HttpStatus.CONFLICT, "Pedido encerrado não pode ser planejado.");
        if (r == null || r.prazoCorte() == null || r.prazoMontagem() == null || r.prazoAcabamento() == null)
            throw erro(HttpStatus.BAD_REQUEST, "Informe os três prazos.");
        LocalDate hoje = LocalDate.now();
        for (LocalDate prazo : List.of(r.prazoCorte(), r.prazoMontagem(), r.prazoAcabamento())) {
            if (!ValidacaoCadastro.dataValida(prazo, hoje) || prazo.isBefore(hoje))
                throw erro(HttpStatus.BAD_REQUEST, "Planeje as etapas com datas de hoje até cinco anos no futuro.");
        }
        if (r.prazoCorte().isAfter(r.prazoMontagem()) || r.prazoMontagem().isAfter(r.prazoAcabamento()))
            throw erro(HttpStatus.BAD_REQUEST, "Prazos devem seguir Corte → Montagem → Acabamento.");
        Integer responsavel = r.idResponsavel()==null ? (Integer)request.getAttribute("mw.usuarioId") : r.idResponsavel();
        exigirUsuarioAtivo(responsavel);
        Integer corte=r.responsavelCorte()==null?responsavel:r.responsavelCorte();
        Integer montagem=r.responsavelMontagem()==null?responsavel:r.responsavelMontagem();
        Integer acabamento=r.responsavelAcabamento()==null?responsavel:r.responsavelAcabamento();
        exigirUsuarioAtivo(corte);exigirUsuarioAtivo(montagem);exigirUsuarioAtivo(acabamento);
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
                """, etapa, prazo, itemId, switch(etapa){case "CORTE" -> corte;case "MONTAGEM" -> montagem;default -> acabamento;});
        }
        return listar(itemId);
    }

    @PatchMapping("/api/etapas/{etapaId}/status")
    @Transactional
    public Map<String,Object> atualizar(@PathVariable Integer etapaId, @RequestBody StatusRequest r, HttpServletRequest request) {
        ReservaEstoque.lock(jdbc);
        var registros=jdbc.queryForList("SELECT * FROM etapa_producao WHERE id_etapa=? FOR UPDATE",etapaId);
        if(registros.isEmpty())throw erro(HttpStatus.NOT_FOUND,"Etapa não encontrada.");
        Map<String,Object> etapa=registros.get(0);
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
        if (!Set.of("PENDENTE", "EM_ANDAMENTO").contains(anterior))
            throw erro(HttpStatus.CONFLICT, "Transição de status inválida.");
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
        if (observacao!=null && observacao.length()>1000) throw erro(HttpStatus.BAD_REQUEST,"Observação deve ter até 1000 caracteres.");
        boolean atrasada=Boolean.TRUE.equals(jdbc.queryForObject("SELECT prazo<CURRENT_DATE FROM etapa_producao WHERE id_etapa=?",Boolean.class,etapaId));
        if(atrasada && "CONCLUIDA".equals(r.status()) && (observacao==null||observacao.isBlank()))
            throw erro(HttpStatus.BAD_REQUEST,"Informe a justificativa para concluir uma etapa atrasada.");
        if ("PENDENTE".equals(anterior) && "CORTE".equals(nomeEtapa)) {
                if(!Boolean.TRUE.equals(r.retiradaConfirmada()))throw erro(HttpStatus.BAD_REQUEST,"Confirme a retirada dos materiais.");
                ReservaEstoque.consumir(jdbc,itemId,pedidoId,usuarioReal);
        }
        jdbc.update("UPDATE pedido SET status = 'EM_PRODUCAO' WHERE id_pedido = ? AND status = 'PENDENTE'", pedidoId);
        if ("EM_ANDAMENTO".equals(r.status())) {
            jdbc.update("""
                UPDATE etapa_producao SET status = 'EM_ANDAMENTO',
                  data_inicio = CURRENT_DATE, observacao = ? WHERE id_etapa = ?
                """, observacao, etapaId);
        } else {
            jdbc.update("""
                UPDATE etapa_producao SET status = 'CONCLUIDA',
                  data_conclusao = CURRENT_DATE, observacao = ? WHERE id_etapa = ?
                """, observacao, etapaId);
        }
        jdbc.update("""
            INSERT INTO historico_etapa(status_anterior, status_novo, id_etapa, id_usuario, observacao)
            VALUES (?, ?, ?, ?, ?)
            """, anterior, r.status(), etapaId, usuarioReal, observacao);
        boolean pedidoConcluido = "CONCLUIDA".equals(r.status()) && ConclusaoProducao.concluirSeCompleto(jdbc, pedidoId);
        Map<String,Object> resposta = new LinkedHashMap<>(obterEtapa(etapaId));
        resposta.put("pedidoConcluido",pedidoConcluido);
        return resposta;
    }

    @GetMapping("/api/itens/{itemId}/historico")
    public List<Map<String,Object>> historico(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return jdbc.queryForList("""
            SELECT h.id_historico AS "idHistorico", e.nome_etapa AS "nomeEtapa",
                   h.status_anterior AS "statusAnterior", h.status_novo AS "statusNovo",
                   h.data_alteracao AS "dataAlteracao", u.nome AS "usuario",h.observacao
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
