package br.com.marcenwork.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.math.BigDecimal;

@Entity
@Table(name = "medida")
public class Medida {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_medida")
    private Integer idMedida;

    @Column(name = "largura", nullable = false, precision = 10, scale = 2)
    private BigDecimal largura;

    @Column(name = "altura", nullable = false, precision = 10, scale = 2)
    private BigDecimal altura;

    @Column(name = "profundidade", nullable = false, precision = 10, scale = 2)
    private BigDecimal profundidade;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_item", nullable = false)
    private ItemPedido item;

    public Medida() {}

    public Integer getIdMedida() {
        return idMedida;
    }
    public void setIdMedida(Integer idMedida) {
        this.idMedida = idMedida;
    }

    public BigDecimal getLargura() {
        return largura;
    }
    public void setLargura(BigDecimal largura) {
        this.largura = largura;
    }

    public BigDecimal getAltura() {
        return altura;
    }
    public void setAltura(BigDecimal altura) {
        this.altura = altura;
    }

    public BigDecimal getProfundidade() {
        return profundidade;
    }
    public void setProfundidade(BigDecimal profundidade) {
        this.profundidade = profundidade;
    }

    public ItemPedido getItem() {
        return item;
    }
    public void setItem(ItemPedido item) {
        this.item = item;
    }

}
