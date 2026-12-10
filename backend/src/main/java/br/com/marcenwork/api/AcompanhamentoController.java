package br.com.marcenwork.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.*;

/** Credencial aleatória por pedido, revogável, sem expor dados cadastrais ou funcionários. */
@RestController
public class AcompanhamentoController {
    private final JdbcTemplate jdbc;
    private final SecureRandom random=new SecureRandom();
    public AcompanhamentoController(JdbcTemplate jdbc){this.jdbc=jdbc;}
    public record Consulta(@NotNull @Positive Integer idPedido, @NotBlank @Pattern(regexp="[0-9]{4}") String codigo) {}
    // Limite de tentativas da instalação local (reinicia com a API). Também limita tentativas entre pedidos.
    private final Map<Integer,Integer> tentativas=new HashMap<>();
    private long janelaInicio=System.nanoTime();
    private int totalTentativas=0;
    private synchronized void limitar(Integer idPedido){
        long agora=System.nanoTime();
        if(agora-janelaInicio>=java.util.concurrent.TimeUnit.HOURS.toNanos(1)){
            janelaInicio=agora;totalTentativas=0;tentativas.clear();
        }
        if(totalTentativas>=60||tentativas.getOrDefault(idPedido,0)>=5)
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Limite de consultas atingido. Tente novamente mais tarde.");
        totalTentativas++;tentativas.merge(idPedido,1,Integer::sum);
    }
    private synchronized void liberarTentativaValida(Integer idPedido){tentativas.remove(idPedido);}
    private String hashPedido(Integer id,String codigo){return hash("mw4:"+id+":"+codigo);}
    private String hash(String codigo){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(codigo.getBytes(StandardCharsets.US_ASCII)));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    @PostMapping("/api/pedidos/{id}/acompanhamento") @Transactional
    public Map<String,Object> gerar(@PathVariable Integer id,HttpServletRequest req){
        if(jdbc.queryForList("SELECT id_pedido FROM pedido WHERE id_pedido=? FOR UPDATE",id).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido não encontrado.");
        var anterior=jdbc.queryForList("SELECT token_hash FROM acesso_acompanhamento WHERE id_pedido=?",String.class,id);
        String codigo;
        do{codigo=String.format(Locale.ROOT,"%04d",random.nextInt(10000));}while(anterior.contains(hashPedido(id,codigo)));
        jdbc.update("""
            INSERT INTO acesso_acompanhamento(id_pedido,token_hash,expira_em,criado_por)
            VALUES(?,?,CURRENT_TIMESTAMP+INTERVAL '30 days',?)
            ON CONFLICT(id_pedido) DO UPDATE SET token_hash=EXCLUDED.token_hash,expira_em=EXCLUDED.expira_em,criado_por=EXCLUDED.criado_por
            """,id,hashPedido(id,codigo),req.getAttribute("mw.usuarioId"));
        return Map.of("codigo",codigo,"idPedido",id,"validadeDias",30);
    }
    @DeleteMapping("/api/pedidos/{id}/acompanhamento") @Transactional @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revogar(@PathVariable Integer id){jdbc.update("DELETE FROM acesso_acompanhamento WHERE id_pedido=?",id);}
    @PostMapping("/api/acompanhamento/consultar") @Transactional(readOnly=true)
    public Map<String,Object> consultar(@Valid @RequestBody Consulta r){
        limitar(r.idPedido());
        Map<String,Object> dados=consultarDados(true, hashPedido(r.idPedido(),r.codigo()));
        liberarTentativaValida(r.idPedido());
        return dados;
    }
    @GetMapping("/api/pedidos/{id}/acompanhamento") @Transactional(readOnly=true)
    public Map<String,Object> visualizar(@PathVariable Integer id, HttpServletRequest req){
        if (!"ADMINISTRADOR".equals(req.getAttribute("mw.perfil")))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Operação restrita ao administrador.");
        return consultarDados(false, id);
    }
    private Map<String,Object> consultarDados(boolean publico, Object parametro){
        // O acesso público continua delimitado pelo token válido; a prévia interna exige administrador.
        String origem = publico ? "acesso_acompanhamento a JOIN pedido p ON p.id_pedido=a.id_pedido" : "pedido p";
        String filtro = publico ? "a.token_hash=? AND a.expira_em>CURRENT_TIMESTAMP" : "p.id_pedido=?";
        var rows=jdbc.queryForList("""
            SELECT p.id_pedido AS "idPedido",p.status,p.prazo_entrega AS prazo,to_char(p.data_pedido,'YYYY-MM-DD') AS "dataPedido",
                   en.status AS "statusEntrega",to_char(en.data_prevista,'YYYY-MM-DD') AS "dataPrevista",to_char(en.data_entrega,'YYYY-MM-DD') AS "dataEntrega",
                   en.modalidade_transporte AS "modalidadeTransporte",en.transportadora,en.codigo_rastreio AS "codigoRastreio",
                   i.id_item AS "idItem",i.nome AS movel,e.nome_etapa AS etapa,e.status AS "statusEtapa", to_char(COALESCE(e.data_inicio,(SELECT MIN(h.data_alteracao)::date FROM historico_etapa h WHERE h.id_etapa=e.id_etapa AND h.status_novo='EM_ANDAMENTO')), 'YYYY-MM-DD') AS "dataInicio",to_char(COALESCE(e.data_conclusao,(SELECT MAX(h.data_alteracao)::date FROM historico_etapa h WHERE h.id_etapa=e.id_etapa AND h.status_novo='CONCLUIDA')), 'YYYY-MM-DD') AS "dataConclusao"
            FROM %s
            LEFT JOIN entrega en ON en.id_pedido=p.id_pedido
            LEFT JOIN item_pedido i ON i.id_pedido=p.id_pedido
            LEFT JOIN etapa_producao e ON e.id_item=i.id_item
            WHERE %s
            ORDER BY i.id_item,CASE e.nome_etapa WHEN 'CORTE' THEN 1 WHEN 'MONTAGEM' THEN 2 WHEN 'ACABAMENTO' THEN 3 ELSE 4 END
            """.formatted(origem,filtro),parametro);
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,publico ? "Código inválido ou expirado." : "Pedido não encontrado.");
        Map<String,Object> resposta=new LinkedHashMap<>();
        for(String k:List.of("idPedido","status","prazo","statusEntrega","dataPrevista","dataPedido","dataEntrega","modalidadeTransporte","transportadora","codigoRastreio"))resposta.put(k,rows.get(0).get(k));
        resposta.put("itens",rows.stream().filter(x->x.get("idItem")!=null).map(x->{Map<String,Object> m=new LinkedHashMap<>();for(String k:List.of("idItem","movel","etapa","statusEtapa","dataInicio","dataConclusao"))m.put(k,x.get(k));return m;}).toList());
        return resposta;
    }
}
