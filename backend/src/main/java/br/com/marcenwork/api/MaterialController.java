package br.com.marcenwork.api;
import br.com.marcenwork.service.ReservaEstoque;

import br.com.marcenwork.dto.*;
import br.com.marcenwork.model.Material;
import br.com.marcenwork.repository.MaterialRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.*;

@RestController
@RequestMapping("/api/materiais")
public class MaterialController {
    private final MaterialRepository repositorio;
    @org.springframework.beans.factory.annotation.Autowired private org.springframework.jdbc.core.JdbcTemplate jdbc;
    public MaterialController(MaterialRepository repositorio) { this.repositorio = repositorio; }

    @GetMapping
    public List<MaterialResponse> listar(@RequestParam(defaultValue = "") String busca) {
        String pesquisa = busca.strip().toLowerCase(Locale.ROOT);
        return repositorio.findAll(Sort.by("nome")).stream()
            .filter(m -> pesquisa.isBlank() || m.getNome().toLowerCase(Locale.ROOT).contains(pesquisa))
            .map(this::resposta).toList();
    }
    @GetMapping("/{id}")
    public MaterialResponse obter(@PathVariable Integer id) { return resposta(exigir(id)); }
    @PostMapping
    @Transactional
    public ResponseEntity<MaterialResponse> criar(@Valid @RequestBody MaterialRequest request) {
        Material m = new Material();
        preencher(m, request);
        m = repositorio.saveAndFlush(m);
        return ResponseEntity.created(URI.create("/api/materiais/" + m.getIdMaterial())).body(resposta(m));
    }
    @PutMapping("/{id}")
    @Transactional
    public MaterialResponse editar(@PathVariable Integer id, @Valid @RequestBody MaterialRequest request) {
        ReservaEstoque.lock(jdbc);
        Material m = exigir(id);
        // Quantidades históricas e reservas não podem ser reinterpretadas em outra unidade.
        if (!Objects.equals(m.getUnidadeMedida(), request.unidadeMedida().strip())) {
            Integer usos = jdbc.queryForObject("""
                SELECT (SELECT count(*) FROM item_material WHERE id_material=?)
                     + (SELECT count(*) FROM movimentacao_estoque WHERE id_material=?)
                     + (SELECT count(*) FROM historico_reserva WHERE id_material=?)
                """, Integer.class, id,id,id);
            if (usos != null && usos > 0) throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Material com histórico ou estimativas não pode mudar de unidade. Cadastre outro material.");
        }
        preencher(m, request);
        return resposta(repositorio.saveAndFlush(m));
    }
    @DeleteMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Integer id) { ReservaEstoque.lock(jdbc); repositorio.delete(exigir(id)); repositorio.flush(); }
    private Material exigir(Integer id) {
        return repositorio.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Material não encontrado."));
    }
    private void preencher(Material m, MaterialRequest r) {
        m.setNome(r.nome().strip());
        m.setTipo(r.tipo().strip());
        m.setUnidadeMedida(r.unidadeMedida().strip());
    }
    private MaterialResponse resposta(Material m) {
        return new MaterialResponse(m.getIdMaterial(), m.getNome(), m.getTipo(), m.getUnidadeMedida());
    }
}
