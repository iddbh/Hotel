-- ============================================
-- Hotel Booking System - 数据库建表脚本
-- 基于 MyBatis-Plus 默认命名策略生成
-- (POJO CamelCase → 表名/字段名 snake_case)
-- ============================================

CREATE DATABASE IF NOT EXISTS hotel_system
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE hotel_system;
SET NAMES utf8mb4;

-- --------------------------------------------
-- 1. 住客表 (guest)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS guest (
    id        INT AUTO_INCREMENT PRIMARY KEY COMMENT '住客ID',
    name      VARCHAR(64)  NOT NULL COMMENT '用户名',
    password  VARCHAR(255) NOT NULL COMMENT '加密后密码',
    email     VARCHAR(128) DEFAULT NULL COMMENT '邮箱',
    root      VARCHAR(16)  DEFAULT '0' COMMENT '权限标识: 0-普通用户 1-管理员',
    balance   DOUBLE       DEFAULT 0 COMMENT '账户余额',
    integral  DOUBLE       DEFAULT 0 COMMENT '积分余额',
    mbti      VARCHAR(16)  DEFAULT NULL COMMENT 'MBTI 性格类型',
    city_preference VARCHAR(64) DEFAULT NULL COMMENT '城市偏好',
    room_type_preference VARCHAR(64) DEFAULT NULL COMMENT '房型偏好'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='住客表';

-- --------------------------------------------
-- 2. 管理员表 (manager)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS manager (
    id       INT AUTO_INCREMENT PRIMARY KEY COMMENT '管理员ID',
    name     VARCHAR(64)  NOT NULL COMMENT '管理员用户名',
    password VARCHAR(255) NOT NULL COMMENT '加密后密码'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员表';

-- --------------------------------------------
-- 3. 地区表 (location)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS location (
    id       INT AUTO_INCREMENT PRIMARY KEY COMMENT '地区ID',
    city     VARCHAR(64) NOT NULL COMMENT '城市名',
    province VARCHAR(64) NOT NULL COMMENT '省份名'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='城市地区表';

-- --------------------------------------------
-- 4. 酒店表 (hotel)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS hotel (
    id          INT AUTO_INCREMENT PRIMARY KEY COMMENT '酒店ID',
    name        VARCHAR(128) NOT NULL COMMENT '酒店名称',
    location_id INT          NOT NULL COMMENT '所属地区ID',
    FOREIGN KEY (location_id) REFERENCES location(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='酒店表';

-- --------------------------------------------
-- 5. 房型表 (type)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS type (
    id       INT AUTO_INCREMENT PRIMARY KEY COMMENT '房型ID',
    room_type VARCHAR(64)  NOT NULL COMMENT '房型名称(如标准间/大床房)',
    hotel_id INT           NOT NULL COMMENT '所属酒店ID',
    price    DOUBLE        NOT NULL DEFAULT 0 COMMENT '每晚价格',
    `service` VARCHAR(512) DEFAULT NULL COMMENT '服务说明',  -- service 是 MySQL 保留字,需反引号
    FOREIGN KEY (hotel_id) REFERENCES hotel(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房型表（含价格和服务）';

-- --------------------------------------------
-- 6. 房间表 (room)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS room (
    id           INT AUTO_INCREMENT PRIMARY KEY COMMENT '房间ID',
    room_num     INT NOT NULL COMMENT '房间号',
    room_type_id INT NOT NULL COMMENT '所属房型ID',
    FOREIGN KEY (room_type_id) REFERENCES type(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房间表（具体到每间房）';

-- --------------------------------------------
-- 7. 预订记录表 (record)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS record (
    id              INT AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
    guest_id        INT  NOT NULL COMMENT '住客ID',
    room_id         INT  NOT NULL COMMENT '房间ID',
    book_start_time DATE NOT NULL COMMENT '入住日期',
    book_end_time   DATE NOT NULL COMMENT '离店日期',
    FOREIGN KEY (guest_id) REFERENCES guest(id),
    FOREIGN KEY (room_id)  REFERENCES room(id),
    -- 防超卖兜底约束：同一房间的同一起住日期不能重复预订
    UNIQUE INDEX uk_room_start (room_id, book_start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预订记录表';

-- --------------------------------------------
-- 7.1. 账户充值消费流水表 (account_transaction)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS account_transaction (
    id               INT AUTO_INCREMENT PRIMARY KEY COMMENT '流水ID',
    guest_id         INT          NOT NULL COMMENT '住客ID',
    transaction_type VARCHAR(32)  NOT NULL COMMENT '交易类型: RECHARGE/CONSUME',
    amount           DOUBLE       NOT NULL COMMENT '交易金额，充值为正，消费为负',
    balance_after    DOUBLE       NOT NULL COMMENT '交易后余额',
    record_id        INT          DEFAULT NULL COMMENT '关联订单ID',
    description      VARCHAR(255) DEFAULT NULL COMMENT '交易说明',
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '交易时间',
    INDEX idx_guest_created (guest_id, created_at),
    FOREIGN KEY (guest_id) REFERENCES guest(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='账户充值消费流水表';

-- --------------------------------------------
-- 7.2. 管理员酒店申领表 (hotel_claim)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS hotel_claim (
    id         INT AUTO_INCREMENT PRIMARY KEY COMMENT '酒店申领ID',
    hotel_id   INT      NOT NULL COMMENT '酒店ID',
    guest_id   INT      NOT NULL COMMENT '管理员用户ID',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '申领时间',
    UNIQUE INDEX uk_hotel_claim_hotel (hotel_id),
    INDEX idx_hotel_claim_guest (guest_id),
    FOREIGN KEY (hotel_id) REFERENCES hotel(id),
    FOREIGN KEY (guest_id) REFERENCES guest(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员酒店申领表';

-- --------------------------------------------
-- 8. 评价表 (evaluation)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation (
    id        INT AUTO_INCREMENT PRIMARY KEY COMMENT '评价ID',
    record_id INT           NOT NULL COMMENT '关联预订记录ID',
    statement VARCHAR(1024) DEFAULT NULL COMMENT '文字评价',
    picture   VARCHAR(512)  DEFAULT NULL COMMENT '图片URL',
    video     VARCHAR(512)  DEFAULT NULL COMMENT '视频URL',
    score     DOUBLE        NOT NULL DEFAULT 0 COMMENT '评分(0~5)',
    hotel_id  INT           NOT NULL COMMENT '被评价酒店ID',
    guest_id  INT           NOT NULL COMMENT '评价人ID',
    FOREIGN KEY (record_id) REFERENCES record(id),
    FOREIGN KEY (hotel_id)  REFERENCES hotel(id),
    FOREIGN KEY (guest_id)  REFERENCES guest(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='住客评价表';

-- --------------------------------------------
-- 9. 收藏表 (collecttable)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS collecttable (
    id       INT AUTO_INCREMENT PRIMARY KEY COMMENT '收藏ID',
    guest_id INT NOT NULL COMMENT '住客ID',
    hotel_id INT NOT NULL COMMENT '酒店ID',
    status   INT DEFAULT 0 COMMENT '收藏状态: 0-取消收藏 1-已收藏',
    FOREIGN KEY (guest_id) REFERENCES guest(id),
    FOREIGN KEY (hotel_id) REFERENCES hotel(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='酒店收藏表';

-- --------------------------------------------
-- 10. 积分商城表 (pointshop)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS pointshop (
    id       INT AUTO_INCREMENT PRIMARY KEY COMMENT '商品ID',
    product  VARCHAR(128) NOT NULL COMMENT '商品名称',
    integral DOUBLE       NOT NULL DEFAULT 0 COMMENT '所需积分',
    picture  VARCHAR(512) DEFAULT NULL COMMENT '商品图片URL'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='积分商城商品表';

-- --------------------------------------------
-- 11. 消息表 (message)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS message (
    id      INT AUTO_INCREMENT PRIMARY KEY COMMENT '消息ID',
    send_id INT          NOT NULL COMMENT '发送方ID（管理员=0或特定id）',
    message VARCHAR(512) NOT NULL COMMENT '消息内容',
    time    DATETIME     DEFAULT NULL COMMENT '发送时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='站内消息表';
