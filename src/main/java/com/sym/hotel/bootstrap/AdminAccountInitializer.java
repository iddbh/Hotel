package com.sym.hotel.bootstrap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import javax.annotation.PostConstruct;
import java.util.List;
import java.util.Map;

@Component
public class AdminAccountInitializer {
    private static final String ADMIN_NAME = "卞睿冬";

    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    @PostConstruct
    public void resetAdminAccount() {
        ensureSupportTables();
        if (adminAccountAlreadyValid()) {
            jdbcTemplate.update("DELETE FROM manager WHERE name = ?", ADMIN_NAME);
            return;
        }
        jdbcTemplate.update("DELETE FROM account_transaction WHERE guest_id IN (SELECT id FROM guest WHERE name = ?)", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM collecttable WHERE guest_id IN (SELECT id FROM guest WHERE name = ?)", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM evaluation WHERE guest_id IN (SELECT id FROM guest WHERE name = ?)", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM record WHERE guest_id IN (SELECT id FROM guest WHERE name = ?)", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM hotel_claim WHERE guest_id IN (SELECT id FROM guest WHERE name = ?)", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM guest WHERE name = ?", ADMIN_NAME);
        jdbcTemplate.update("DELETE FROM manager WHERE name = ?", ADMIN_NAME);

        jdbcTemplate.update(
            "INSERT INTO guest (name, password, email, root, balance, integral) VALUES (?, ?, ?, '1', 0, 0)",
            ADMIN_NAME,
            passwordEncoder.encode("123456"),
            "bianruidong.admin@hotel.local"
        );
    }

    private boolean adminAccountAlreadyValid() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
            "SELECT id, password, root FROM guest WHERE name = ?",
            ADMIN_NAME
        );
        if (rows.size() != 1) {
            return false;
        }
        Object root = rows.get(0).get("root");
        Object password = rows.get(0).get("password");
        return "1".equals(String.valueOf(root))
            && password != null
            && passwordEncoder.matches("123456", String.valueOf(password));
    }

    private void ensureSupportTables() {
        jdbcTemplate.execute(
            "CREATE TABLE IF NOT EXISTS account_transaction (" +
                "id INT AUTO_INCREMENT PRIMARY KEY," +
                "guest_id INT NOT NULL," +
                "transaction_type VARCHAR(32) NOT NULL," +
                "amount DOUBLE NOT NULL," +
                "balance_after DOUBLE NOT NULL," +
                "record_id INT DEFAULT NULL," +
                "description VARCHAR(255) DEFAULT NULL," +
                "created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                "INDEX idx_guest_created (guest_id, created_at)," +
                "CONSTRAINT fk_account_transaction_guest FOREIGN KEY (guest_id) REFERENCES guest(id)" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
        );
        jdbcTemplate.execute(
            "CREATE TABLE IF NOT EXISTS hotel_claim (" +
                "id INT AUTO_INCREMENT PRIMARY KEY," +
                "hotel_id INT NOT NULL," +
                "guest_id INT NOT NULL," +
                "created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
                "UNIQUE INDEX uk_hotel_claim_hotel (hotel_id)," +
                "INDEX idx_hotel_claim_guest (guest_id)," +
                "CONSTRAINT fk_hotel_claim_hotel FOREIGN KEY (hotel_id) REFERENCES hotel(id)," +
                "CONSTRAINT fk_hotel_claim_guest FOREIGN KEY (guest_id) REFERENCES guest(id)" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
        );
    }
}
