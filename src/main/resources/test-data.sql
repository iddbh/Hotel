-- ============================================
-- Hotel Booking System - 测试初始数据
-- 在运行 schema.sql 之后执行此脚本
-- ============================================

USE hotel_system;
SET NAMES utf8mb4;

-- ============================================
-- 1. 管理员
--   密码原文: 123456 (BCrypt 加密)
-- ============================================
INSERT INTO manager (name, password) VALUES
('admin', '$2b$10$XY5658C9lkFl1/qmriotUeySRuk8PUd0oO5.c6frP5SST2cXwYGf.');

-- ============================================
-- 2. 住客
--   密码原文: 123456 (BCrypt 加密)
-- ============================================
INSERT INTO guest (name, password, email, root, balance, integral, mbti, city_preference, room_type_preference) VALUES
('zhangsan', '$2b$10$XY5658C9lkFl1/qmriotUeySRuk8PUd0oO5.c6frP5SST2cXwYGf.', 'zhangsan@example.com', '0', 5000, 200, 'ENFJ', '深圳市', '大床房'),
('lisi',     '$2b$10$XY5658C9lkFl1/qmriotUeySRuk8PUd0oO5.c6frP5SST2cXwYGf.', 'lisi@example.com',     '0', 3000, 100, 'ISTJ', '杭州市', '标准间'),
('manager1', '$2b$10$XY5658C9lkFl1/qmriotUeySRuk8PUd0oO5.c6frP5SST2cXwYGf.', 'mgr@example.com',     '1', 0,    0, NULL, NULL, NULL);

-- ============================================
-- 3. 城市地区
-- ============================================
INSERT INTO location (province, city) VALUES
('广东省', '深圳市'),
('广东省', '广州市'),
('北京市', '北京市'),
('上海市', '上海市'),
('浙江省', '杭州市');

-- ============================================
-- 4. 酒店
-- ============================================
INSERT INTO hotel (name, location_id) VALUES
('深圳湾万豪酒店',       1),
('深圳塘朗大酒店',       1),
('广州珠江新城希尔顿',   2),
('北京王府井大酒店',     3),
('上海外滩华尔道夫',     4),
('杭州西湖国宾馆',       5);

-- ============================================
-- 5. 房型
-- ============================================
INSERT INTO type (room_type, hotel_id, price, `service`) VALUES
-- 酒店1 (深圳湾万豪)
('标准间',  1, 388, '含早 WIFI 24小时热水'),
('大床房',  1, 588, '含早 WIFI 海景阳台 浴缸'),
('套房',    1, 1288, '含早 WIFI 行政酒廊 管家服务'),
-- 酒店2 (塘朗大酒店)
('标准间',  2, 288, 'WIFI 24小时热水'),
('大床房',  2, 488, 'WIFI 山景 浴缸'),
-- 酒店3 (广州希尔顿)
('标准间',  3, 458, '含早 WIFI 健身房'),
('大床房',  3, 688, '含早 WIFI 珠江夜景'),
-- 酒店4 (北京王府井)
('标准间',  4, 558, '含早 WIFI 故宫景观'),
('大床房',  4, 888, '含早 WIFI 行政酒廊'),
-- 酒店5 (上海外滩)
('标准间',  5, 888, '含早 WIFI 外滩景观'),
('大床房',  5, 1288, '含早 WIFI 黄浦江全景 管家服务'),
-- 酒店6 (杭州西湖)
('标准间',  6, 688, '含早 WIFI 湖景'),
('大床房',  6, 988, '含早 WIFI 西湖全景 庭院');

-- ============================================
-- 6. 房间（每个房型 3 间）
-- ============================================
-- 用存储过程批量生成房间
DELIMITER //
CREATE PROCEDURE generate_rooms()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_type_id INT;
    DECLARE cur CURSOR FOR SELECT id FROM type ORDER BY id;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;
    read_loop: LOOP
        FETCH cur INTO v_type_id;
        IF done THEN LEAVE read_loop; END IF;

        INSERT INTO room (room_num, room_type_id) VALUES
        (101, v_type_id),
        (102, v_type_id),
        (103, v_type_id);
    END LOOP;
    CLOSE cur;
END //
DELIMITER ;

CALL generate_rooms();
DROP PROCEDURE IF EXISTS generate_rooms;

-- ============================================
-- 7. 积分商城
-- ============================================
INSERT INTO pointshop (product, integral, picture) VALUES
('50元房费抵扣券',  500,  NULL),
('100元房费抵扣券', 900,  NULL),
('免费升级房型券',  1500, NULL),
('酒店周边纪念品',  300,  NULL);

-- ============================================
-- 8. 示例预订记录（今天起的数据）
-- ============================================
INSERT INTO record (guest_id, room_id, book_start_time, book_end_time) VALUES
-- zhangsan 订了深圳湾万豪标准间101 (room_id=1) 明天起3天
(1, 1, CURDATE() + INTERVAL 1 DAY, CURDATE() + INTERVAL 4 DAY),
-- lisi 订了杭州西湖大床房 (room_id=39) 后天起2天
(2, 39, CURDATE() + INTERVAL 2 DAY, CURDATE() + INTERVAL 4 DAY);

-- ============================================
-- 9. 示例评价
-- ============================================
INSERT INTO evaluation (record_id, statement, picture, video, score, hotel_id, guest_id) VALUES
(1, '酒店环境很好，海景非常漂亮，服务态度也很棒！', NULL, NULL, 4.5, 1, 1);
