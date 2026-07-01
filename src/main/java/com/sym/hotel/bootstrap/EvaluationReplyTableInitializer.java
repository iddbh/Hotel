package com.sym.hotel.bootstrap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.annotation.PostConstruct;

@Component
public class EvaluationReplyTableInitializer {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void addReplyColumnsIfMissing() {
        addColumn("parent_id", "INT DEFAULT NULL");
        addColumn("created_at", "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP");
    }

    private void addColumn(String columnName, String definition) {
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'evaluation' AND COLUMN_NAME = ?",
            Integer.class,
            columnName
        );
        if (count == null || count == 0) {
            jdbcTemplate.execute("ALTER TABLE evaluation ADD COLUMN " + columnName + " " + definition);
        }
    }
}
