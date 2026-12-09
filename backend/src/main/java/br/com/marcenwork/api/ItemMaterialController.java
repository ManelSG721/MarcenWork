package br.com.marcenwork.api;
import br.com.marcenwork.service.ReservaEstoque;

import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;

/** Quantificação manual conferível; NÃO calcula automaticamente chapas/corte. */
@RestController
public class ItemMaterialController {
    private final JdbcTemplate jdbc;
    public ItemMaterialController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record Quantidade(BigDecimal quantidadeEstimada, String observacao) {}

    @GetMapping("/api/itens/{itemId}/materiais")
    public List<Map<String,Object>> listar(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return jdbc.queryForList("""
            SELECT im.id_item_material AS "idItemMaterial", im.id_item AS "idItem",
                   m.id_material AS "idMaterial", m.nome, m.tipo,
                   m.unidade_medida AS "unidadeMedida", im.quantidade_estimada AS "quantidadeEstimada",
                   im.observacao,im.revisao_necessaria AS "revisaoNecessaria",COALESCE(r.quantidade,0) AS reservado,COALESCE(c.quantidade,0) AS retirado
            FROM item_material im JOIN material m ON m.id_material=im.id_material
            LEFT JOIN reserva_material r ON r.id_item=im.id_item AND r.id_material=im.id_material
            LEFT JOIN movimentacao_estoque c ON c.id_item=im.id_item AND c.id_material=im.id_material
            WHERE im.id_item=? ORDER BY m.nome
            """, itemId);
    }

    @PutMapping("/api/itens/{itemId}/materiais/{materialId}")
    @Transactional
    public Map<String,Object> salvar(@PathVariable Integer itemId, @PathVariable Integer materialId,
                                        @RequestBody Quantidade dados, jakarta.servlet.http.HttpServletRequest http) {
        ReservaEstoque.lock(jdbc); ReservaEstoque.editavel(jdbc,itemId);
        exigirItemEditavel(itemId);
        if (jdbc.queryForList("SELECT id_material FROM material WHERE id_material=? FOR UPDATE", materialId).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Material não encontrado.");
        if (dados == null || dados.quantidadeEstimada() == null || dados.quantidadeEstimada().signum()<=0 || dados.quantidadeEstimada().stripTrailingZeros().scale()>3 || dados.quantidadeEstimada().compareTo(new BigDecimal("999999999.999"))>0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantidade estimada deve ser positiva, até 999999999,999 e com até três casas decimais.");
        jdbc.update("""
            INSERT INTO item_material (id_item,id_material,quantidade_estimada,observacao)
            VALUES (?,?,?,?) ON CONFLICT (id_item,id_material) DO UPDATE SET
            quantidade_estimada=EXCLUDED.quantidade_estimada, observacao=EXCLUDED.observacao, modelo_calculo=NULL, perda_percentual=NULL, revisao_necessaria=FALSE
            """, itemId, materialId, dados.quantidadeEstimada(), dados.observacao());
        boolean reservado=ReservaEstoque.reservar(jdbc,itemId,(Integer)http.getAttribute("mw.usuarioId"));
        Map<String,Object> resposta=new LinkedHashMap<>(listar(itemId).stream().filter(m -> ((Number)m.get("idMaterial")).intValue()==materialId).findFirst().orElseThrow());
        resposta.put("reservaIntegral",reservado);return resposta;
    }

    @DeleteMapping("/api/itens/{itemId}/materiais/{materialId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remover(@PathVariable Integer itemId, @PathVariable Integer materialId, jakarta.servlet.http.HttpServletRequest http) {
        ReservaEstoque.lock(jdbc); ReservaEstoque.editavel(jdbc,itemId);
        exigirItemEditavel(itemId);
        jdbc.update("DELETE FROM item_material WHERE id_item=? AND id_material=?", itemId, materialId);
        ReservaEstoque.reservar(jdbc,itemId,(Integer)http.getAttribute("mw.usuarioId"));
    }
    private void exigirItem(Integer id) {
        if (jdbc.queryForObject("SELECT count(*) FROM item_pedido WHERE id_item=?",Integer.class,id)!=1)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Item não encontrado.");
    }
    private void exigirItemEditavel(Integer id) {
        exigirItem(id);
        String status=jdbc.queryForObject("""
            SELECT p.status FROM pedido p JOIN item_pedido i ON i.id_pedido=p.id_pedido WHERE i.id_item=?
            """,String.class,id);
        if (!Set.of("PENDENTE","EM_PRODUCAO").contains(status))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Pedido encerrado não permite ajustes de materiais.");
    }
}
