package br.com.marcenwork.api;

import br.com.marcenwork.dto.*;
import br.com.marcenwork.model.*;
import br.com.marcenwork.repository.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.*;

@RestController
public class ItemController {
    private final ItemPedidoRepository itens;
    private final PedidoRepository pedidos;
    private final MedidaRepository medidas;
    public ItemController(ItemPedidoRepository itens, PedidoRepository pedidos, MedidaRepository medidas) {
        this.itens = itens; this.pedidos = pedidos; this.medidas = medidas;
    }

    @GetMapping("/api/pedidos/{pedidoId}/itens")
    public List<ItemResponse> listarItens(@PathVariable Integer pedidoId) {
        exigirPedido(pedidoId);
        return itens.findAll(Sort.by("idItem")).stream()
            .filter(i -> i.getPedido().getIdPedido().equals(pedidoId))
            .map(this::respostaItem).toList();
    }

    @PostMapping("/api/pedidos/{pedidoId}/itens")
    @Transactional
    public ResponseEntity<ItemResponse> criarItem(@PathVariable Integer pedidoId, @Valid @RequestBody ItemRequest r) {
        Pedido p = exigirPedido(pedidoId);
        if (p.getStatus().equals("CONCLUIDO") || p.getStatus().equals("CANCELADO")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado não aceita novos itens.");
        }
        ItemPedido i = new ItemPedido();
        i.setPedido(p); i.setNome(r.nome().strip()); i.setDescricao(r.descricao());
        i.setTipoMovel(r.tipoMovel().strip()); i.setCaracteristicas(r.caracteristicas());
        i = itens.saveAndFlush(i);
        return ResponseEntity.created(URI.create("/api/itens/" + i.getIdItem())).body(respostaItem(i));
    }

    @GetMapping("/api/itens/{itemId}")
    public ItemResponse obterItem(@PathVariable Integer itemId) { return respostaItem(exigirItem(itemId)); }

    @GetMapping("/api/itens/{itemId}/medidas")
    public List<MedidaResponse> listarMedidas(@PathVariable Integer itemId) {
        exigirItem(itemId);
        return medidas.findAll(Sort.by("idMedida")).stream()
            .filter(m -> m.getItem().getIdItem().equals(itemId))
            .map(this::respostaMedida).toList();
    }

    @PostMapping("/api/itens/{itemId}/medidas")
    @Transactional
    public ResponseEntity<MedidaResponse> adicionarMedida(@PathVariable Integer itemId,
            @Valid @RequestBody MedidaRequest r) {
        ItemPedido item = exigirItem(itemId);
        if (item.getPedido().getStatus().equals("CONCLUIDO") || item.getPedido().getStatus().equals("CANCELADO")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado não aceita novas medidas.");
        }
        Medida m = new Medida(); m.setItem(item);
        m.setLargura(r.largura()); m.setAltura(r.altura()); m.setProfundidade(r.profundidade());
        m = medidas.saveAndFlush(m);
        return ResponseEntity.created(URI.create("/api/medidas/" + m.getIdMedida())).body(respostaMedida(m));
    }

    @PutMapping("/api/itens/{itemId}")
    @Transactional
    public ItemResponse atualizarItem(@PathVariable Integer itemId, @Valid @RequestBody ItemRequest r) {
        ItemPedido i = exigirItem(itemId);
        if (Set.of("CONCLUIDO", "CANCELADO").contains(i.getPedido().getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado não pode ter o item alterado.");
        }
        i.setNome(r.nome().strip());
        i.setTipoMovel(r.tipoMovel().strip());
        i.setDescricao(r.descricao());
        i.setCaracteristicas(r.caracteristicas());
        return respostaItem(itens.saveAndFlush(i));
    }

    @PutMapping("/api/medidas/{medidaId}")
    @Transactional
    public MedidaResponse atualizarMedida(@PathVariable Integer medidaId, @Valid @RequestBody MedidaRequest r) {
        Medida m = exigirMedida(medidaId);
        if (Set.of("CONCLUIDO", "CANCELADO").contains(m.getItem().getPedido().getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado não pode ter medidas alteradas.");
        }
        m.setLargura(r.largura());m.setAltura(r.altura());m.setProfundidade(r.profundidade());
        return respostaMedida(medidas.saveAndFlush(m));
    }

    @DeleteMapping("/api/medidas/{medidaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void removerMedida(@PathVariable Integer medidaId) {
        Medida m = exigirMedida(medidaId);
        if (Set.of("CONCLUIDO", "CANCELADO").contains(m.getItem().getPedido().getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido encerrado não pode ter medidas removidas.");
        }
        if (medidas.findAll().stream().filter(x -> x.getItem().getIdItem().equals(m.getItem().getIdItem())).count() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "É preciso manter pelo menos uma medida no item.");
        }
        medidas.delete(m);medidas.flush();
    }

    private Medida exigirMedida(Integer id) {
        return medidas.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Medida não encontrada."));
    }

    private Pedido exigirPedido(Integer id) {
        return pedidos.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido não encontrado."));
    }
    private ItemPedido exigirItem(Integer id) {
        return itens.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Item não encontrado."));
    }
    private ItemResponse respostaItem(ItemPedido i) {
        return new ItemResponse(i.getIdItem(), i.getPedido().getIdPedido(),
            i.getNome(), i.getDescricao(), i.getTipoMovel(), i.getCaracteristicas());
    }
    private MedidaResponse respostaMedida(Medida m) {
        return new MedidaResponse(m.getIdMedida(), m.getItem().getIdItem(),
            m.getLargura(), m.getAltura(), m.getProfundidade());
    }
}
