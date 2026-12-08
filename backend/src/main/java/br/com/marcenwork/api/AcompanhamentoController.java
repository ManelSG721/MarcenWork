package br.com.marcenwork.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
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
    public record Consulta(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{43}") String codigo) {}
    private String hash(String codigo){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(codigo.getBytes(StandardCharsets.US_ASCII)));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    @PostMapping("/api/pedidos/{id}/acompanhamento") @Transactional
    public Map<String,Object> gerar(@PathVariable Integer id,HttpServletRequest req){
        if(jdbc.queryForList("SELECT id_pedido FROM pedido WHERE id_pedido=? FOR UPDATE",id).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido não encontrado.");
        byte[] b=new byte[32];random.nextBytes(b);String codigo=Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        jdbc.update("""
            INSERT INTO acesso_acompanhamento(id_pedido,token_hash,expira_em,criado_por)
            VALUES(?,?,CURRENT_TIMESTAMP+INTERVAL '30 days',?)
            ON CONFLICT(id_pedido) DO UPDATE SET token_hash=EXCLUDED.token_hash,expira_em=EXCLUDED.expira_em,criado_por=EXCLUDED.criado_por
            """,id,hash(codigo),req.getAttribute("mw.usuarioId"));
        return Map.of("codigo",codigo,"validadeDias",30);
    }
    @DeleteMapping("/api/pedidos/{id}/acompanhamento") @Transactional @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revogar(@PathVariable Integer id){jdbc.update("DELETE FROM acesso_acompanhamento WHERE id_pedido=?",id);}
    @PostMapping("/api/acompanhamento/consultar") @Transactional(readOnly=true)
    public Map<String,Object> consultar(@Valid @RequestBody Consulta r){
        // Uma consulta SQL delimita todos os dados ao token válido, sem aceitar id de pedido externo.
        var rows=jdbc.queryForList("""
            SELECT p.id_pedido AS "idPedido",p.status,p.prazo_entrega AS prazo,
                   en.status AS "statusEntrega",en.data_prevista AS "dataPrevista",
                   i.id_item AS "idItem",i.nome AS movel,e.nome_etapa AS etapa,e.status AS "statusEtapa"
            FROM acesso_acompanhamento a JOIN pedido p ON p.id_pedido=a.id_pedido
            LEFT JOIN entrega en ON en.id_pedido=p.id_pedido
            LEFT JOIN item_pedido i ON i.id_pedido=p.id_pedido
            LEFT JOIN etapa_producao e ON e.id_item=i.id_item
            WHERE a.token_hash=? AND a.expira_em>CURRENT_TIMESTAMP
            ORDER BY i.id_item,CASE e.nome_etapa WHEN 'CORTE' THEN 1 WHEN 'MONTAGEM' THEN 2 WHEN 'ACABAMENTO' THEN 3 ELSE 4 END
            """,hash(r.codigo()));
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Código inválido ou expirado.");
        Map<String,Object> resposta=new LinkedHashMap<>();
        for(String k:List.of("idPedido","status","prazo","statusEntrega","dataPrevista"))resposta.put(k,rows.get(0).get(k));
        resposta.put("itens",rows.stream().filter(x->x.get("idItem")!=null).map(x->{Map<String,Object> m=new LinkedHashMap<>();for(String k:List.of("idItem","movel","etapa","statusEtapa"))m.put(k,x.get(k));return m;}).toList());
        return resposta;
    }
}
