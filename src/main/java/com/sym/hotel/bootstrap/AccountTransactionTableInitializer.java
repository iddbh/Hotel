package com.sym.hotel.bootstrap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.annotation.PostConstruct;

@Component
public class AccountTransactionTableInitializer {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void createTableIfMissing() {
        jdbcTemplate.execute(
            "CREATE TABLE IF NOT EXISTS account_transaction (" +
                "id INT AUTO_INCREMENT PRIMARY KEY COMMENT '流水ID'," +
                "guest_id INT NOT NULL COMMENT '住客ID'," +
                "transaction_type VARCHAR(32) NOT NULL COMMENT '交易类型: RECHARGE/CONSUME'," +
                "amount DOUBLE NOT NULL COMMENT '交易金额，充值为正，消费为负'," +
                "balance_after DOUBLE NOT NULL COMMENT '交易后余额'," +
                "record_id INT DEFAULT NULL COMMENT '关联订单ID'," +
                "description VARCHAR(255) DEFAULT NULL COMMENT '交易说明'," +
                "created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '交易时间'," +
                "INDEX idx_guest_created (guest_id, created_at)," +
                "CONSTRAINT fk_account_transaction_guest FOREIGN KEY (guest_id) REFERENCES guest(id)" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='账户充值消费流水表'"
        );
    }
}
