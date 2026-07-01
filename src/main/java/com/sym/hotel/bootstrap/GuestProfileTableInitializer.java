package com.sym.hotel.bootstrap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.annotation.PostConstruct;

@Component
public class GuestProfileTableInitializer {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void addProfileColumnsIfMissing() {
        addColumn("nickname", "VARCHAR(64) DEFAULT NULL COMMENT '昵称'");
        addColumn("avatar_url", "VARCHAR(512) DEFAULT NULL COMMENT '头像地址'");
        addColumn("bio", "VARCHAR(255) DEFAULT NULL COMMENT '个人简介'");
        addColumn("gender", "VARCHAR(16) DEFAULT NULL COMMENT '性别'");
        addColumn("birthday", "VARCHAR(32) DEFAULT NULL COMMENT '生日'");
        addColumn("travel_tags", "VARCHAR(255) DEFAULT NULL COMMENT '旅行标签'");
        addColumn("hotel_style_preference", "VARCHAR(128) DEFAULT NULL COMMENT '酒店风格偏好'");
        addColumn("budget_preference", "VARCHAR(64) DEFAULT NULL COMMENT '预算偏好'");
        addColumn("companion_preference", "VARCHAR(64) DEFAULT NULL COMMENT '同行偏好'");
    }

    private void addColumn(String columnName, String definition) {
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'guest' AND COLUMN_NAME = ?",
            Integer.class,
            columnName
        );
        if (count == null || count == 0) {
            jdbcTemplate.execute("ALTER TABLE guest ADD COLUMN " + columnName + " " + definition);
        }
    }
}
