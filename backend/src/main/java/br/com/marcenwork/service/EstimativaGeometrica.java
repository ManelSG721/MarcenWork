package br.com.marcenwork.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Estimativa geometrica SIMPLIFICADA de area de paineis e fita de borda.
 * Nao executa plano de corte, nao considera ferragens e nao garante
 * que as pecas caibam em chapas comerciais.
 * Todas as dimensoes recebidas devem estar em centimetros.
 */
public final class EstimativaGeometrica {
    private EstimativaGeometrica() {}

    public enum Modelo { TAMPO_MESA, PAINEL, CAIXA_SEM_PORTAS }
    public record Dimensoes(Integer idMedida, BigDecimal largura, BigDecimal altura,
                            BigDecimal profundidade) {}
    public record Linha(Integer idMedida, BigDecimal areaM2, BigDecimal bordaMetros) {}
    public record Resultado(String modelo, int quantidadeMedidas, BigDecimal perdaPercentual,
                            BigDecimal areaLiquidaM2, BigDecimal areaComPerdaM2,
                            BigDecimal bordaLinearMetros, List<Linha> detalhamento,
                            String aviso) {}

    private static final BigDecimal CEM = new BigDecimal("100");
    private static final BigDecimal DEZ_MIL = new BigDecimal("10000");
    private static final BigDecimal DOIS = new BigDecimal("2");

    public static Resultado calcular(Modelo modelo, BigDecimal perdaPercentual, List<Dimensoes> medidas) {
        Objects.requireNonNull(modelo, "Modelo e obrigatorio.");
        if (perdaPercentual == null || perdaPercentual.compareTo(BigDecimal.ZERO) < 0
                || perdaPercentual.compareTo(new BigDecimal("30")) > 0)
            throw new IllegalArgumentException("Margem de perda permitida: entre 0 e 30%.");
        if (medidas == null || medidas.isEmpty())
            throw new IllegalArgumentException("Cadastre ao menos uma medida antes de calcular a estimativa.");

        List<Linha> linhas = new ArrayList<>();
        BigDecimal totalArea = BigDecimal.ZERO;
        BigDecimal totalBorda = BigDecimal.ZERO;
        for (Dimensoes m : medidas) {
            if (m == null || m.largura() == null || m.altura() == null || m.profundidade() == null
                    || m.largura().signum() <= 0 || m.altura().signum() <= 0 || m.profundidade().signum() <= 0)
                throw new IllegalArgumentException("Todas as dimensoes devem ser maiores que zero.");
            BigDecimal w = m.largura(), h = m.altura(), d = m.profundidade();
            BigDecimal areaCm2;
            BigDecimal bordaCm;
            switch (modelo) {
                case TAMPO_MESA -> {
                    areaCm2 = w.multiply(d);
                    bordaCm = w.add(d).multiply(DOIS);
                }
                case PAINEL -> {
                    areaCm2 = w.multiply(h);
                    bordaCm = w.add(h).multiply(DOIS);
                }
                case CAIXA_SEM_PORTAS -> {
                    // 2 laterais (H x D), 2 horizontais (W x D) e 1 fundo (W x H).
                    areaCm2 = h.multiply(d).multiply(DOIS)
                        .add(w.multiply(d).multiply(DOIS)).add(w.multiply(h));
                    // Arestas frontais externas; somente referencia, sem fita de portas.
                    bordaCm = w.add(h).multiply(DOIS);
                }
                default -> throw new IllegalArgumentException("Modelo desconhecido.");
            }
            BigDecimal areaM2 = areaCm2.divide(DEZ_MIL, 6, RoundingMode.HALF_UP);
            BigDecimal bordaM = bordaCm.divide(CEM, 6, RoundingMode.HALF_UP);
            totalArea = totalArea.add(areaM2);
            totalBorda = totalBorda.add(bordaM);
            linhas.add(new Linha(m.idMedida(), areaM2.setScale(3, RoundingMode.HALF_UP),
                                 bordaM.setScale(3, RoundingMode.HALF_UP)));
        }
        BigDecimal areaComPerda = totalArea.multiply(BigDecimal.ONE.add(
            perdaPercentual.divide(CEM, 6, RoundingMode.HALF_UP)));
        return new Resultado(modelo.name(), linhas.size(), perdaPercentual,
            totalArea.setScale(3, RoundingMode.HALF_UP),
            areaComPerda.setScale(3, RoundingMode.HALF_UP),
            totalBorda.setScale(3, RoundingMode.HALF_UP), List.copyOf(linhas),
            "Estimativa geometrica simplificada em m2 e metros lineares; nao e plano de corte, nao inclui ferragens, portas ou viabilidade de chapas comerciais.");
    }
}
