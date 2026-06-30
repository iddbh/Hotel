-- ============================================
-- Hotel Booking System - 扩展酒店数据
-- 可重复执行：按酒店名、房型和房间号避免重复插入
-- 覆盖城市：深圳市、广州市、北京市、上海市、杭州市
-- ============================================

USE hotel_system;
SET NAMES utf8mb4;

DROP TEMPORARY TABLE IF EXISTS hotel_seed;
CREATE TEMPORARY TABLE hotel_seed (
    province VARCHAR(64) NOT NULL,
    city VARCHAR(64) NOT NULL,
    hotel_name VARCHAR(128) NOT NULL,
    standard_price DOUBLE NOT NULL,
    king_price DOUBLE NOT NULL,
    suite_price DOUBLE NOT NULL,
    service_note VARCHAR(512) NOT NULL
);

INSERT INTO hotel_seed (province, city, hotel_name, standard_price, king_price, suite_price, service_note) VALUES
-- 深圳市：补足热门城市 10 家
('广东省', '深圳市', '深圳前海湾悦榕酒店', 528, 728, 1388, '近前海湾 含早 WIFI 健身房 城市景观'),
('广东省', '深圳市', '深圳南山科技园雅辰酒店', 468, 668, 1188, '近科技园 WIFI 自助早餐 商务会议室'),
('广东省', '深圳市', '深圳福田中心逸衡酒店', 498, 698, 1288, '近会展中心 含早 WIFI 行政酒廊'),
('广东省', '深圳市', '深圳罗湖口岸丽景酒店', 398, 598, 998, '近口岸 WIFI 24小时热水 交通便利'),
('广东省', '深圳市', '深圳大梅沙海景度假酒店', 688, 988, 1688, '海景阳台 含早 泳池 亲子设施'),
('广东省', '深圳市', '深圳蛇口邮轮中心美居酒店', 458, 658, 1088, '近邮轮中心 WIFI 海岸步道'),
('广东省', '深圳市', '深圳宝安机场云端酒店', 428, 628, 1088, '机场接送 含早 WIFI 快速入住'),
('广东省', '深圳市', '深圳龙岗星河吉酒店', 388, 588, 988, '近商圈 WIFI 免费停车 健身房'),

-- 广州市：补足热门城市 10 家
('广东省', '广州市', '广州天河城雅致酒店', 438, 638, 1088, '近天河城 WIFI 自助早餐 健身房'),
('广东省', '广州市', '广州琶洲会展中心美爵酒店', 498, 728, 1288, '近展馆 商务会议室 WIFI 行政礼遇'),
('广东省', '广州市', '广州白云机场铂尔曼酒店', 528, 758, 1388, '机场接驳 含早 WIFI 健身房'),
('广东省', '广州市', '广州北京路岭南酒店', 368, 568, 968, '近北京路 WIFI 老城美食 交通便利'),
('广东省', '广州市', '广州越秀公园花园酒店', 458, 668, 1188, '近越秀公园 含早 花园景观'),
('广东省', '广州市', '广州番禺长隆亲子酒店', 588, 888, 1588, '近长隆 亲子主题 早餐 游乐接驳'),
('广东省', '广州市', '广州海珠滨江艺选酒店', 428, 628, 1088, '珠江夜景 WIFI 设计客房'),
('广东省', '广州市', '广州沙面悦庭酒店', 398, 598, 998, '近沙面 欧式街区 WIFI 下午茶'),
('广东省', '广州市', '广州黄埔科学城万枫酒店', 388, 588, 988, '近科学城 免费停车 WIFI 商务办公'),

-- 北京市：补足热门城市 10 家
('北京市', '北京市', '北京国贸中心嘉里酒店', 688, 988, 1688, '近国贸 含早 WIFI 行政酒廊'),
('北京市', '北京市', '北京三里屯太古里逸扉酒店', 628, 898, 1588, '近三里屯 设计客房 WIFI 健身房'),
('北京市', '北京市', '北京中关村科技园希岸酒店', 488, 688, 1188, '近中关村 商务办公 WIFI 早餐'),
('北京市', '北京市', '北京望京凯悦嘉轩酒店', 528, 728, 1288, '近望京 SOHO WIFI 健身房'),
('北京市', '北京市', '北京大兴机场云境酒店', 458, 658, 1088, '机场接送 快速入住 WIFI'),
('北京市', '北京市', '北京奥体中心景澜酒店', 568, 788, 1388, '近鸟巢水立方 含早 城市景观'),
('北京市', '北京市', '北京前门胡同院落酒店', 498, 698, 1188, '四合院风格 WIFI 近前门'),
('北京市', '北京市', '北京西单金融街雅阁酒店', 588, 828, 1488, '近金融街 商务会议室 行政礼遇'),
('北京市', '北京市', '北京环球影城度假酒店', 788, 1088, 1888, '近环球影城 亲子设施 接驳服务'),

-- 上海市：补足热门城市 10 家
('上海市', '上海市', '上海陆家嘴中心瑞吉酒店', 888, 1288, 2288, '近陆家嘴 江景客房 行政酒廊'),
('上海市', '上海市', '上海南京东路璞悦酒店', 688, 988, 1688, '近南京路 WIFI 设计客房'),
('上海市', '上海市', '上海虹桥枢纽逸衡酒店', 528, 758, 1288, '近虹桥机场高铁 商务办公 WIFI'),
('上海市', '上海市', '上海静安寺雅诗阁酒店', 628, 898, 1588, '近静安寺 公寓式客房 健身房'),
('上海市', '上海市', '上海新天地衡山精品酒店', 668, 968, 1688, '近新天地 设计客房 下午茶'),
('上海市', '上海市', '上海迪士尼亲子度假酒店', 788, 1088, 1888, '近迪士尼 亲子主题 接驳服务'),
('上海市', '上海市', '上海徐家汇美居酒店', 498, 698, 1188, '近徐家汇 WIFI 商圈便利'),
('上海市', '上海市', '上海浦东机场云栖酒店', 468, 668, 1088, '机场接送 24小时前台 WIFI'),
('上海市', '上海市', '上海苏河湾艺境酒店', 588, 828, 1488, '苏河湾景观 WIFI 艺术空间'),

-- 杭州市：补足普通城市 5 家
('浙江省', '杭州市', '杭州钱江新城柏悦风尚酒店', 628, 888, 1588, '钱江新城夜景 含早 WIFI'),
('浙江省', '杭州市', '杭州武林广场美爵酒店', 458, 658, 1088, '近武林广场 商圈便利 WIFI'),
('浙江省', '杭州市', '杭州滨江互联网雅辰酒店', 428, 628, 1088, '近滨江园区 商务办公 免费停车'),
('浙江省', '杭州市', '杭州西溪湿地度假酒店', 688, 988, 1688, '西溪湿地景观 亲子设施 庭院');

INSERT INTO location (province, city)
SELECT DISTINCT s.province, s.city
FROM hotel_seed s
WHERE NOT EXISTS (
    SELECT 1 FROM location l WHERE l.province = s.province AND l.city = s.city
);

INSERT INTO hotel (name, location_id)
SELECT s.hotel_name, l.id
FROM hotel_seed s
JOIN location l ON l.province = s.province AND l.city = s.city
WHERE NOT EXISTS (
    SELECT 1 FROM hotel h WHERE h.name = s.hotel_name
);

INSERT INTO type (room_type, hotel_id, price, `service`)
SELECT '标准间', h.id, s.standard_price, CONCAT(s.service_note, ' 标准间')
FROM hotel_seed s
JOIN hotel h ON h.name = s.hotel_name
WHERE NOT EXISTS (
    SELECT 1 FROM type t WHERE t.hotel_id = h.id AND t.room_type = '标准间'
);

INSERT INTO type (room_type, hotel_id, price, `service`)
SELECT '大床房', h.id, s.king_price, CONCAT(s.service_note, ' 大床房')
FROM hotel_seed s
JOIN hotel h ON h.name = s.hotel_name
WHERE NOT EXISTS (
    SELECT 1 FROM type t WHERE t.hotel_id = h.id AND t.room_type = '大床房'
);

INSERT INTO type (room_type, hotel_id, price, `service`)
SELECT '套房', h.id, s.suite_price, CONCAT(s.service_note, ' 套房')
FROM hotel_seed s
JOIN hotel h ON h.name = s.hotel_name
WHERE NOT EXISTS (
    SELECT 1 FROM type t WHERE t.hotel_id = h.id AND t.room_type = '套房'
);

INSERT INTO room (room_num, room_type_id)
SELECT room_numbers.room_num, t.id
FROM type t
JOIN hotel h ON h.id = t.hotel_id
JOIN hotel_seed s ON s.hotel_name = h.name
JOIN (
    SELECT 101 AS room_num
    UNION ALL SELECT 102
    UNION ALL SELECT 103
    UNION ALL SELECT 201
    UNION ALL SELECT 202
) room_numbers
WHERE NOT EXISTS (
    SELECT 1 FROM room r WHERE r.room_type_id = t.id AND r.room_num = room_numbers.room_num
);

DROP TEMPORARY TABLE IF EXISTS hotel_seed;
