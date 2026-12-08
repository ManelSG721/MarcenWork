package br.com.marcenwork.repository;

import br.com.marcenwork.model.Medida;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MedidaRepository extends JpaRepository<Medida, Integer> {
}
