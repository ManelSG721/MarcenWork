package br.com.marcenwork.api;
import br.com.marcenwork.service.ValidacaoCadastro;
import br.com.marcenwork.service.ReservaEstoque;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import java.util.*;

/** Estoque real por material e unidade; estimativas não efetuam baixa. */
@RestController
@RequestMapping("/api/estoque")
public class EstoqueController {
    private final JdbcTemplate jdbc;
    public EstoqueController(JdbcTemplate jdbc) { this.jdbc=jdbc; }
    public record Configuracao(@NotNull @DecimalMin("0") @Digits(integer=9,fraction=3) BigDecimal minimo,
        @DecimalMin(value="0",inclusive=false) @Digits(integer=9,fraction=3) BigDecimal larguraMm,
        @DecimalMin(value="0",inclusive=false) @Digits(integer=9,fraction=3) BigDecimal espessuraMm) {}
    public record Movimento(@NotBlank @Pattern(regexp="ENTRADA|SAIDA") String tipo,
        @NotNull @DecimalMin(value="0",inclusive=false) @Digits(integer=9,fraction=3) BigDecimal quantidade,
        @NotBlank @Size(max=255) String motivo, @Positive Integer idPedido, @Positive Integer idFornecedor, @Pattern(regexp="MANUAL|RECEBIMENTO|DEVOLUCAO|RETIRADA_COMPLEMENTAR") String natureza) {}

    private static final String SALDOS = """
        SELECT m.id_material AS "idMaterial",m.nome,m.tipo,m.unidade_medida AS unidade,
               m.estoque_minimo AS minimo,m.largura_mm AS "larguraMm",m.espessura_mm AS "espessuraMm",
               COALESCE(s.saldo,0) AS saldo, COALESCE(r.reservado,0) AS reservado, COALESCE(s.saldo,0)-COALESCE(r.reservado,0) AS disponivel,COALESCE(s.total,0) AS "totalMovimentos",
               (COALESCE(s.saldo,0)-COALESCE(r.reservado,0)<=m.estoque_minimo) AS critico
        FROM material m LEFT JOIN (
          SELECT id_material,SUM(CASE WHEN tipo='ENTRADA' THEN quantidade ELSE -quantidade END) saldo,
                 COUNT(*) total FROM movimentacao_estoque GROUP BY id_material
        ) s ON s.id_material=m.id_material LEFT JOIN (SELECT id_material,SUM(quantidade) reservado FROM reserva_material GROUP BY id_material) r ON r.id_material=m.id_material
        """;
    @GetMapping
    public List<Map<String,Object>> listar() { return jdbc.queryForList(SALDOS+" ORDER BY m.nome,m.id_material"); }
    private void bloquear(Integer id) {
        if(jdbc.queryForList("SELECT id_material FROM material WHERE id_material=? FOR UPDATE",id).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Material não encontrado.");
    }
    @PutMapping("/{id}/configuracao") @Transactional
    public void configurar(@PathVariable Integer id,@Valid @RequestBody Configuracao r) {
        ReservaEstoque.lock(jdbc);
        bloquear(id);
        jdbc.update("UPDATE material SET estoque_minimo=?,largura_mm=?,espessura_mm=? WHERE id_material=?",r.minimo(),r.larguraMm(),r.espessuraMm(),id);
    }
    @PostMapping("/{id}/movimentacoes") @Transactional @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> movimentar(@PathVariable Integer id,@Valid @RequestBody Movimento r,HttpServletRequest request) {
        ReservaEstoque.lock(jdbc);
        bloquear(id); // Serializa baixas simultâneas no mesmo material.
        
        if("SAIDA".equals(r.tipo()) && ReservaEstoque.disponivel(jdbc,id).compareTo(r.quantidade())<0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Saldo insuficiente para esta saída.");
        if(r.idPedido()!=null && jdbc.queryForList("SELECT id_pedido FROM pedido WHERE id_pedido=?",r.idPedido()).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido não encontrado.");
        String natureza=r.natureza()==null?"MANUAL":r.natureza();
        if("RECEBIMENTO".equals(natureza) && !"ENTRADA".equals(r.tipo()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Recebimento deve ser uma entrada.");
        if("RETIRADA_COMPLEMENTAR".equals(natureza)){
            if(!"SAIDA".equals(r.tipo())||r.idPedido()==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe o pedido e a quantidade retirada.");
            String estado=jdbc.queryForObject("SELECT status FROM pedido WHERE id_pedido=?",String.class,r.idPedido());
            if(!"EM_PRODUCAO".equals(estado))throw new ResponseStatusException(HttpStatus.CONFLICT,"Retirada complementar exige pedido em produção.");
        }
        if("DEVOLUCAO".equals(natureza)){
            if(!"ENTRADA".equals(r.tipo())||r.idPedido()==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe o pedido e a quantidade devolvida.");
            BigDecimal limite=jdbc.queryForObject("""
                SELECT COALESCE(SUM(CASE WHEN natureza IN ('BAIXA_AUTOMATICA','RETIRADA_COMPLEMENTAR') THEN quantidade WHEN natureza='DEVOLUCAO' THEN -quantidade ELSE 0 END),0)
                FROM movimentacao_estoque WHERE id_material=? AND id_pedido=?
                """,BigDecimal.class,id,r.idPedido());
            if(limite.compareTo(r.quantidade())<0)throw new ResponseStatusException(HttpStatus.CONFLICT,"Devolução superior à quantidade retirada e ainda não devolvida para este pedido.");
        }
        if(r.idFornecedor()!=null && (!"ENTRADA".equals(r.tipo()) || "DEVOLUCAO".equals(natureza) || jdbc.queryForList("SELECT 1 FROM material_fornecedor mf JOIN fornecedor f USING(id_fornecedor) WHERE mf.id_material=? AND mf.id_fornecedor=? AND f.ativo",id,r.idFornecedor()).isEmpty()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Fornecedor ativo vinculado ao material é obrigatório quando informado.");
        return jdbc.queryForMap("""
            INSERT INTO movimentacao_estoque(id_material,tipo,quantidade,motivo,id_pedido,id_usuario,id_fornecedor,natureza)
            VALUES (?,?,?,?,?,?,?,?) RETURNING id_movimentacao AS "idMovimentacao"
            """,id,r.tipo(),r.quantidade(),r.motivo().strip(),r.idPedido(),request.getAttribute("mw.usuarioId"),r.idFornecedor(),natureza);
    }
    @GetMapping("/{id}/movimentacoes")
    public List<Map<String,Object>> historico(@PathVariable Integer id) {
        return jdbc.queryForList("""
            SELECT e.id_movimentacao AS id,e.tipo,e.natureza,e.quantidade,e.motivo,e.id_pedido AS "idPedido",
                   u.nome AS usuario,e.data_movimentacao AS data, f.nome AS fornecedor
            FROM movimentacao_estoque e JOIN usuario u ON u.id_usuario=e.id_usuario
            LEFT JOIN fornecedor f ON f.id_fornecedor=e.id_fornecedor WHERE e.id_material=? ORDER BY e.id_movimentacao DESC
            """,id);
    }
    @GetMapping("/consumo")
    public List<Map<String,Object>> consumo(@RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate inicio,@RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate fim) {
        if(!ValidacaoCadastro.dataValida(inicio,LocalDate.now()) || !ValidacaoCadastro.dataValida(fim,LocalDate.now()) || fim.isAfter(LocalDate.now()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Período deve conter datas entre 2000 e hoje.");
        if(inicio.isAfter(fim))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Período inválido.");
        return jdbc.queryForList("""
            SELECT m.nome,m.unidade_medida AS unidade,
                SUM(CASE WHEN e.tipo='ENTRADA' THEN e.quantidade ELSE 0 END) AS entradas,
                SUM(CASE WHEN e.tipo='SAIDA' THEN e.quantidade ELSE 0 END) AS saidas
            FROM movimentacao_estoque e JOIN material m ON m.id_material=e.id_material
            WHERE e.data_movimentacao >= CAST(? AS date) AND e.data_movimentacao < CAST(? AS date)+INTERVAL '1 day'
            GROUP BY m.id_material,m.nome,m.unidade_medida ORDER BY m.nome,m.id_material
            """,inicio,fim);
    }
    @GetMapping("/pedidos/{id}/comparacao")
    public List<Map<String,Object>> comparar(@PathVariable Integer id) {
        if(jdbc.queryForList("SELECT id_pedido FROM pedido WHERE id_pedido=?",id).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido não encontrado.");
        return jdbc.queryForList("""
            SELECT s.*,e.estimado,e.reserva AS "reservaPedido",e.consumido,GREATEST(e.estimado-s.disponivel-COALESCE(e.reserva,0)-COALESCE(e.consumido,0),0) AS falta
            FROM ("""+SALDOS+"""
            ) s JOIN (
                SELECT im.id_material,SUM(im.quantidade_estimada) estimado, SUM(COALESCE(r.quantidade,0)) reserva, SUM(COALESCE(c.quantidade,0)) consumido
                FROM item_material im JOIN item_pedido i ON i.id_item=im.id_item
                LEFT JOIN reserva_material r ON r.id_item=im.id_item AND r.id_material=im.id_material LEFT JOIN movimentacao_estoque c ON c.id_item=im.id_item AND c.id_material=im.id_material
                WHERE i.id_pedido=? GROUP BY im.id_material
            ) e ON e.id_material=s."idMaterial" ORDER BY s.nome
            """,id);
    }
    @PostMapping("/itens/{item}/reservar") @Transactional
    public Map<String,Object> reservar(@PathVariable Integer item,HttpServletRequest http){
        ReservaEstoque.lock(jdbc);
        if(jdbc.queryForList("SELECT 1 FROM item_pedido WHERE id_item=?",item).isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Item não encontrado.");
        return Map.of("reservado",ReservaEstoque.reservar(jdbc,item,(Integer)http.getAttribute("mw.usuarioId")));
    }
    @GetMapping("/itens/{item}/reservas")
    public List<Map<String,Object>> reservas(@PathVariable Integer item){return jdbc.queryForList("SELECT m.id_material AS \"idMaterial\",m.nome,m.unidade_medida AS unidade,r.quantidade FROM reserva_material r JOIN material m USING(id_material) WHERE r.id_item=? ORDER BY m.nome",item);}
    @GetMapping("/{id}/reservas/historico")
    public List<Map<String,Object>> historicoReservas(@PathVariable Integer id){return jdbc.queryForList("SELECT h.tipo,h.quantidade,h.data,h.id_item AS \"idItem\",i.id_pedido AS \"idPedido\",u.nome AS usuario FROM historico_reserva h JOIN usuario u USING(id_usuario) JOIN item_pedido i USING(id_item) WHERE h.id_material=? ORDER BY h.id DESC",id);}
}
