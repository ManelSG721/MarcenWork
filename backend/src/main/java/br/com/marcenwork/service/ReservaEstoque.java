package br.com.marcenwork.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;

/** Chamadas exclusivamente dentro de transações. Lock global simplifica concorrência no pequeno negócio. */
public final class ReservaEstoque {
    private ReservaEstoque() {}
    public static void lock(JdbcTemplate j) { j.query("SELECT pg_advisory_xact_lock(624106)", (org.springframework.jdbc.core.RowCallbackHandler) rs -> { }); }
    private static ResponseStatusException erro(String msg) { return new ResponseStatusException(HttpStatus.CONFLICT,msg); }
    public static void editavel(JdbcTemplate j,int item) {
        if (j.queryForObject("SELECT count(*) FROM etapa_producao WHERE id_item=? AND status<>'PENDENTE'",Integer.class,item)>0)
            throw erro("Produção iniciada: estimativas e medidas não podem ser alteradas. Registre ajustes no estoque.");
    }
    public static void revisarMedidas(JdbcTemplate j,int item,int usuario,boolean mudouTipo) {
        editavel(j,item);
        var estimativas=j.queryForList("SELECT id_material,modelo_calculo,perda_percentual FROM item_material WHERE id_item=? ORDER BY id_material",item);
        if(estimativas.isEmpty())return;
        var medidas=j.query("SELECT id_medida,largura,altura,profundidade FROM medida WHERE id_item=? ORDER BY id_medida",(rs,n)->new EstimativaGeometrica.Dimensoes(rs.getInt("id_medida"),rs.getBigDecimal("largura"),rs.getBigDecimal("altura"),rs.getBigDecimal("profundidade")),item);
        for(var e:estimativas){
            int mat=(Integer)e.get("id_material");
            if(mudouTipo || e.get("modelo_calculo")==null){
                j.update("UPDATE item_material SET revisao_necessaria=TRUE,modelo_calculo=NULL,perda_percentual=NULL WHERE id_item=? AND id_material=?",item,mat);continue;
            }
            var calculo=EstimativaGeometrica.calcular(EstimativaGeometrica.Modelo.valueOf((String)e.get("modelo_calculo")),(BigDecimal)e.get("perda_percentual"),medidas);
            if(calculo.areaComPerdaM2().signum()<=0 || calculo.areaComPerdaM2().compareTo(new BigDecimal("999999999.999"))>0)
                throw erro("As medidas resultam em quantidade fora dos limites de estoque. Revise as dimensões.");
            j.update("UPDATE item_material SET quantidade_estimada=?,revisao_necessaria=FALSE WHERE id_item=? AND id_material=?",calculo.areaComPerdaM2(),item,mat);
        }
        reservar(j,item,usuario);
    }
    public static BigDecimal disponivel(JdbcTemplate j,int material) {
        return j.queryForObject("""
            SELECT COALESCE((SELECT SUM(CASE WHEN tipo='ENTRADA' THEN quantidade ELSE -quantidade END) FROM movimentacao_estoque WHERE id_material=?),0)
            -COALESCE((SELECT SUM(quantidade) FROM reserva_material WHERE id_material=?),0)
            """,BigDecimal.class,material,material);
    }
    private static void evento(JdbcTemplate j,int item,int mat,String tipo,BigDecimal q,int usuario) {
        j.update("INSERT INTO historico_reserva(id_item,id_material,tipo,quantidade,id_usuario) VALUES (?,?,?,?,?)",item,mat,tipo,q,usuario);
    }
    public static void liberar(JdbcTemplate j,int item,int usuario) {
        for(var x:j.queryForList("DELETE FROM reserva_material WHERE id_item=? RETURNING id_material,quantidade",item))
            evento(j,item,(Integer)x.get("id_material"),"LIBERACAO",(BigDecimal)x.get("quantidade"),usuario);
    }
    public static boolean reservar(JdbcTemplate j,int item,int usuario) {
        editavel(j,item);
        String status=j.queryForObject("SELECT p.status FROM pedido p JOIN item_pedido i ON i.id_pedido=p.id_pedido WHERE i.id_item=?",String.class,item);
        if(!Set.of("PENDENTE","EM_PRODUCAO").contains(status))throw erro("Pedido encerrado.");
        var estimativas=j.queryForList("SELECT id_material,quantidade_estimada FROM item_material WHERE id_item=? ORDER BY id_material",item);
        if(j.queryForObject("SELECT count(*) FROM item_material WHERE id_item=? AND revisao_necessaria",Integer.class,item)>0){liberar(j,item,usuario);return false;}
        var atuais=j.queryForList("SELECT id_material,quantidade FROM reserva_material WHERE id_item=? ORDER BY id_material",item);
        if(!estimativas.isEmpty() && estimativas.size()==atuais.size() && estimativas.stream().allMatch(e->atuais.stream().anyMatch(a->a.get("id_material").equals(e.get("id_material")) && ((BigDecimal)a.get("quantidade")).compareTo((BigDecimal)e.get("quantidade_estimada"))==0)))return true;
        liberar(j,item,usuario);
        if(estimativas.isEmpty())return false;
        for(var x:estimativas)if(disponivel(j,(Integer)x.get("id_material")).compareTo((BigDecimal)x.get("quantidade_estimada"))<0)return false;
        for(var x:estimativas){int mat=(Integer)x.get("id_material");BigDecimal q=(BigDecimal)x.get("quantidade_estimada");
            j.update("INSERT INTO reserva_material(id_item,id_material,quantidade) VALUES (?,?,?)",item,mat,q);evento(j,item,mat,"RESERVA",q,usuario);}
        return true;
    }
    public static void consumir(JdbcTemplate j,int item,int pedido,int usuario) {
        if(j.queryForObject("SELECT count(*) FROM item_material WHERE id_item=? AND revisao_necessaria",Integer.class,item)>0)throw erro("Revise as estimativas após a alteração do móvel ou das medidas.");
        var estimativas=j.queryForList("SELECT id_material,quantidade_estimada FROM item_material WHERE id_item=? ORDER BY id_material",item);
        var reservas=j.queryForList("SELECT id_material,quantidade FROM reserva_material WHERE id_item=? ORDER BY id_material",item);
        if(estimativas.isEmpty() || estimativas.size()!=reservas.size())throw erro("Salve as estimativas e reserve todos os materiais antes de iniciar o corte.");
        for(int i=0;i<estimativas.size();i++){
            var e=estimativas.get(i);var a=reservas.get(i);int mat=(Integer)e.get("id_material");BigDecimal q=(BigDecimal)e.get("quantidade_estimada");
            if(!e.get("id_material").equals(a.get("id_material"))||q.compareTo((BigDecimal)a.get("quantidade"))!=0||disponivel(j,mat).signum()<0)throw erro("Reserva inconsistente. Solicite revisão do administrador.");
            j.update("INSERT INTO movimentacao_estoque(id_material,tipo,quantidade,motivo,id_pedido,id_usuario,id_item,natureza) VALUES (?,'SAIDA',?,'Retirada automática para produção',?,?,?,'BAIXA_AUTOMATICA')",mat,q,pedido,usuario,item);
            evento(j,item,mat,"CONSUMO",q,usuario);
        }
        j.update("DELETE FROM reserva_material WHERE id_item=?",item);
    }
}
