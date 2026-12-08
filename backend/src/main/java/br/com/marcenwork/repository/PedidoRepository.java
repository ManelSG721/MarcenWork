package br.com.marcenwork.repository;

import br.com.marcenwork.model.Pedido;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Integer> {
    boolean existsByCliente_IdCliente(Integer idCliente);
    java.util.List<Pedido> findByCliente_IdCliente(Integer idCliente);
}
