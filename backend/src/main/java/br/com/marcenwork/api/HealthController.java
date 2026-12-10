package br.com.marcenwork.api;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {
    private final JdbcTemplate jdbc;
    public HealthController(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    @GetMapping
    public Map<String, String> health() {
        String nomeBanco = jdbc.queryForObject("SELECT current_database()", String.class);
        return Map.of("sistema", "MarcenWork", "api", "online", "banco", "conectado", "nomeBanco", nomeBanco, "versao", "7-final-2", "instancia", java.util.Objects.toString(System.getenv("MW_INSTANCIA"), "manual"));
    }
}
