package br.com.marcenwork.api;
import br.com.marcenwork.service.ReservaEstoque;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/fornecedores")
public class FornecedorController {
    private final JdbcTemplate jdbc;
    public FornecedorController(JdbcTemplate jdbc){this.jdbc=jdbc;}
    public record Dados(@NotBlank @Size(max=120) String nome,@Size(max=30) String cnpj,
        @NotBlank @Size(max=40) String telefone,@Email @Size(max=150) String email,
        @Size(max=255) String endereco,@Size(max=120) String contato,@Size(max=100) String especialidade,
        @Size(max=2000) String observacao,@Min(0) @Max(3650) Integer prazoDias,@NotNull Boolean ativo){}
    public record Vinculo(@NotNull @Positive Integer idMaterial,@NotNull Boolean principal){}
    private void existe(int id){if(jdbc.queryForList("SELECT 1 FROM fornecedor WHERE id_fornecedor=?",id).isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Fornecedor não encontrado.");}
    private static final String CAMPOS="id_fornecedor AS \"idFornecedor\",nome,cnpj,telefone,email,endereco,contato,especialidade,observacao,prazo_dias AS \"prazoDias\",ativo";
    @GetMapping public List<Map<String,Object>> listar(){return jdbc.queryForList("SELECT "+CAMPOS+" FROM fornecedor ORDER BY nome,id_fornecedor");}
    @PostMapping @Transactional @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> criar(@Valid @RequestBody Dados d){return jdbc.queryForMap("INSERT INTO fornecedor(nome,cnpj,telefone,email,endereco,contato,especialidade,observacao,prazo_dias,ativo) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING "+CAMPOS,d.nome().strip(),d.cnpj(),d.telefone().strip(),d.email(),d.endereco(),d.contato(),d.especialidade(),d.observacao(),d.prazoDias(),d.ativo());}
    @PutMapping("/{id}") @Transactional
    public void editar(@PathVariable int id,@Valid @RequestBody Dados d){ReservaEstoque.lock(jdbc);existe(id);jdbc.update("UPDATE fornecedor SET nome=?,cnpj=?,telefone=?,email=?,endereco=?,contato=?,especialidade=?,observacao=?,prazo_dias=?,ativo=? WHERE id_fornecedor=?",d.nome().strip(),d.cnpj(),d.telefone().strip(),d.email(),d.endereco(),d.contato(),d.especialidade(),d.observacao(),d.prazoDias(),d.ativo(),id);}
    @GetMapping("/{id}/materiais") public List<Map<String,Object>> materiais(@PathVariable int id){existe(id);return jdbc.queryForList("SELECT m.id_material AS \"idMaterial\",m.nome,m.unidade_medida AS unidade,mf.principal FROM material_fornecedor mf JOIN material m USING(id_material) WHERE id_fornecedor=? ORDER BY m.nome",id);}
    @GetMapping("/material/{id}") public List<Map<String,Object>> porMaterial(@PathVariable int id){return jdbc.queryForList("SELECT f.id_fornecedor AS \"idFornecedor\",f.nome,f.telefone,f.prazo_dias AS \"prazoDias\",mf.principal FROM material_fornecedor mf JOIN fornecedor f USING(id_fornecedor) WHERE mf.id_material=? AND f.ativo ORDER BY mf.principal DESC,f.nome",id);}
    @PutMapping("/{id}/materiais") @Transactional public void vincular(@PathVariable int id,@Valid @RequestBody Vinculo v){ReservaEstoque.lock(jdbc);existe(id);if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT ativo FROM fornecedor WHERE id_fornecedor=?",Boolean.class,id)))throw new ResponseStatusException(HttpStatus.CONFLICT,"Fornecedor inativo não pode receber novos vínculos.");if(jdbc.queryForList("SELECT 1 FROM material WHERE id_material=?",v.idMaterial()).isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Material não encontrado.");if(v.principal())jdbc.update("UPDATE material_fornecedor SET principal=FALSE WHERE id_material=?",v.idMaterial());jdbc.update("INSERT INTO material_fornecedor(id_material,id_fornecedor,principal) VALUES (?,?,?) ON CONFLICT(id_material,id_fornecedor) DO UPDATE SET principal=EXCLUDED.principal",v.idMaterial(),id,v.principal());}
    @DeleteMapping("/{id}/materiais/{material}") @Transactional @ResponseStatus(HttpStatus.NO_CONTENT) public void desvincular(@PathVariable int id,@PathVariable int material){ReservaEstoque.lock(jdbc);jdbc.update("DELETE FROM material_fornecedor WHERE id_fornecedor=? AND id_material=?",id,material);}
}
