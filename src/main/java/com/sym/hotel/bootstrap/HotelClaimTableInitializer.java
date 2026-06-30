package com.sym.hotel.bootstrap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.annotation.PostConstruct;

@Component
public class HotelClaimTableInitializer {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void createTableIfMissing() {
        jdbcTemplate.execute(
            "CREATE TABLE IF NOT EXISTS hotel_claim (" +
                "id INT AUTO_INCREMENT PRIMARY KEY COMMENT '酒店申领ID'," +
                "hotel_id INT NOT NULL COMMENT '酒店ID'," +
                "guest_id INT NOT NULL COMMENT '管理员用户ID'," +
                "created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '申领时间'," +
                "UNIQUE INDEX uk_hotel_claim_hotel (hotel_id)," +
                "INDEX idx_hotel_claim_guest (guest_id)," +
                "CONSTRAINT fk_hotel_claim_hotel FOREIGN KEY (hotel_id) REFERENCES hotel(id)," +
                "CONSTRAINT fk_hotel_claim_guest FOREIGN KEY (guest_id) REFERENCES guest(id)" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员酒店申领表'"
        );
    }
}
