package br.com.marcenwork.api;
import br.com.marcenwork.service.ReservaEstoque;

import br.com.marcenwork.service.EstimativaGeometrica;
import br.com.marcenwork.service.EstimativaGeometrica.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;

/** Calculo e registro opcional de estimativa de area de paineis por item. */
@RestController
@RequestMapping("/api/itens/{itemId}/estimativa")
public class EstimativaController {
    private final JdbcTemplate jdbc;
    public EstimativaController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record AplicarEstimativa(String modelo, BigDecimal perdaPercentual,
                                    Integer idMaterial, Boolean sobrescrever) {}

    @GetMapping
    public Resultado consultar(@PathVariable Integer itemId,
            @RequestParam(defaultValue = "TAMPO_MESA") String modelo,
            @RequestParam(defaultValue = "10") BigDecimal perdaPercentual) {
        exigirItem(itemId);
        return calcular(itemId, modelo, perdaPercentual);
    }

    @PostMapping("/aplicar")
    @Transactional
    public Map<String,Object> aplicar(@PathVariable Integer itemId, @RequestBody AplicarEstimativa r, jakarta.servlet.http.HttpServletRequest http) {
        ReservaEstoque.lock(jdbc); ReservaEstoque.editavel(jdbc,itemId);
        String status = exigirItem(itemId);
        if (!Set.of("PENDENTE", "EM_PRODUCAO").contains(status))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido finalizado não pode ter materiais alterados.");
        if (r == null || r.idMaterial() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe idMaterial (material com unidade m2).");
        Resultado estimativa = calcular(itemId,
            r.modelo() == null ? "TAMPO_MESA" : r.modelo(),
            r.perdaPercentual() == null ? new BigDecimal("10") : r.perdaPercentual());
        if(estimativa.areaComPerdaM2().signum()<=0 || estimativa.areaComPerdaM2().compareTo(new BigDecimal("999999999.999"))>0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Estimativa fora dos limites de estoque.");
        var materiais = jdbc.queryForList("SELECT unidade_medida FROM material WHERE id_material = ? FOR UPDATE", r.idMaterial());
        if (materiais.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Material não encontrado.");
        String unidade = ((String) materiais.get(0).get("unidade_medida"))
            .replace("²", "2").replace(" ", "").toUpperCase(Locale.ROOT);
        if (!Set.of("M2", "METROQUADRADO", "METROSQUADRADOS").contains(unidade))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Para salvar a estimativa de area, o material precisa ter unidade m2.");
        Integer existente = jdbc.queryForObject(
            "SELECT count(*) FROM item_material WHERE id_item = ? AND id_material = ?",
            Integer.class, itemId, r.idMaterial());
        if (existente != null && existente > 0 && !Boolean.TRUE.equals(r.sobrescrever()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Ja existe uma quantidade para este material. Use sobrescrever=true para atualizar.");
        jdbc.update("""
            INSERT INTO item_material (id_item,id_material,quantidade_estimada,observacao,modelo_calculo,perda_percentual,revisao_necessaria)
            VALUES (?, ?, ?, ?, ?, ?, FALSE)
            ON CONFLICT(id_item,id_material) DO UPDATE SET
                quantidade_estimada = EXCLUDED.quantidade_estimada,
                observacao = EXCLUDED.observacao, modelo_calculo=EXCLUDED.modelo_calculo, perda_percentual=EXCLUDED.perda_percentual, revisao_necessaria=FALSE
            """, itemId, r.idMaterial(), estimativa.areaComPerdaM2(),
            "Estimativa geometrica " + estimativa.modelo() +
            ", perda de " + estimativa.perdaPercentual() + "%. Conferir plano de corte manualmente.",estimativa.modelo(),estimativa.perdaPercentual());
        boolean reservado=ReservaEstoque.reservar(jdbc,itemId,(Integer)http.getAttribute("mw.usuarioId"));
        return Map.of("reservado",reservado,"idItem", itemId, "idMaterial", r.idMaterial(),
            "quantidadeEstimadaM2", estimativa.areaComPerdaM2(),
            "modelo", estimativa.modelo(), "sobrescreveu", existente != null && existente > 0);
    }

    private Resultado calcular(Integer itemId, String nomeModelo, BigDecimal perdaPercentual) {
        Modelo modelo;
        try { modelo = Modelo.valueOf(nomeModelo.toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException | NullPointerException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Modelos permitidos: TAMPO_MESA, PAINEL, CAIXA_SEM_PORTAS.");
        }
        List<Dimensoes> medidas = jdbc.query("""
            SELECT id_medida, largura, altura, profundidade FROM medida
            WHERE id_item = ? ORDER BY id_medida
            """, (rs, index) -> new Dimensoes(rs.getInt("id_medida"),
                rs.getBigDecimal("largura"), rs.getBigDecimal("altura"),
                rs.getBigDecimal("profundidade")), itemId);
        try { return EstimativaGeometrica.calcular(modelo, perdaPercentual, medidas); }
        catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    private String exigirItem(Integer itemId) {
        var resultado = jdbc.queryForList("""
            SELECT p.status FROM item_pedido i JOIN pedido p ON p.id_pedido = i.id_pedido
            WHERE i.id_item = ?
            """, itemId);
        if (resultado.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Item não encontrado.");
        return (String) resultado.get(0).get("status");
    }
}
