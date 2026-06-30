-- ============================================
-- 修复历史 Docker MySQL 数据卷中种子数据的中文编码
-- 适用于曾用非 UTF-8 mysql 客户端导入 SQL 的本地开发库
-- ============================================

USE hotel_system;
SET NAMES utf8mb4;

UPDATE location SET province='广东省', city='深圳市' WHERE id=1;
UPDATE location SET province='广东省', city='广州市' WHERE id=2;
UPDATE location SET province='北京市', city='北京市' WHERE id=3;
UPDATE location SET province='上海市', city='上海市' WHERE id=4;
UPDATE location SET province='浙江省', city='杭州市' WHERE id=5;

UPDATE hotel SET name='深圳湾万豪酒店' WHERE id=1;
UPDATE hotel SET name='深圳塘朗大酒店' WHERE id=2;
UPDATE hotel SET name='广州珠江新城希尔顿' WHERE id=3;
UPDATE hotel SET name='北京王府井大酒店' WHERE id=4;
UPDATE hotel SET name='上海外滩华尔道夫' WHERE id=5;
UPDATE hotel SET name='杭州西湖国宾馆' WHERE id=6;
UPDATE hotel SET name='深圳前海湾悦榕酒店' WHERE id=7;
UPDATE hotel SET name='深圳南山科技园雅辰酒店' WHERE id=8;
UPDATE hotel SET name='深圳福田中心逸衡酒店' WHERE id=9;
UPDATE hotel SET name='深圳罗湖口岸丽景酒店' WHERE id=10;
UPDATE hotel SET name='深圳大梅沙海景度假酒店' WHERE id=11;
UPDATE hotel SET name='深圳蛇口邮轮中心美居酒店' WHERE id=12;
UPDATE hotel SET name='深圳宝安机场云端酒店' WHERE id=13;
UPDATE hotel SET name='深圳龙岗星河吉酒店' WHERE id=14;
UPDATE hotel SET name='广州天河城雅致酒店' WHERE id=15;
UPDATE hotel SET name='广州琶洲会展中心美爵酒店' WHERE id=16;
UPDATE hotel SET name='广州白云机场铂尔曼酒店' WHERE id=17;
UPDATE hotel SET name='广州北京路岭南酒店' WHERE id=18;
UPDATE hotel SET name='广州越秀公园花园酒店' WHERE id=19;
UPDATE hotel SET name='广州番禺长隆亲子酒店' WHERE id=20;
UPDATE hotel SET name='广州海珠滨江艺选酒店' WHERE id=21;
UPDATE hotel SET name='广州沙面悦庭酒店' WHERE id=22;
UPDATE hotel SET name='广州黄埔科学城万枫酒店' WHERE id=23;
UPDATE hotel SET name='北京国贸中心嘉里酒店' WHERE id=24;
UPDATE hotel SET name='北京三里屯太古里逸扉酒店' WHERE id=25;
UPDATE hotel SET name='北京中关村科技园希岸酒店' WHERE id=26;
UPDATE hotel SET name='北京望京凯悦嘉轩酒店' WHERE id=27;
UPDATE hotel SET name='北京大兴机场云境酒店' WHERE id=28;
UPDATE hotel SET name='北京奥体中心景澜酒店' WHERE id=29;
UPDATE hotel SET name='北京前门胡同院落酒店' WHERE id=30;
UPDATE hotel SET name='北京西单金融街雅阁酒店' WHERE id=31;
UPDATE hotel SET name='北京环球影城度假酒店' WHERE id=32;
UPDATE hotel SET name='上海陆家嘴中心瑞吉酒店' WHERE id=33;
UPDATE hotel SET name='上海南京东路璞悦酒店' WHERE id=34;
UPDATE hotel SET name='上海虹桥枢纽逸衡酒店' WHERE id=35;
UPDATE hotel SET name='上海静安寺雅诗阁酒店' WHERE id=36;
UPDATE hotel SET name='上海新天地衡山精品酒店' WHERE id=37;
UPDATE hotel SET name='上海迪士尼亲子度假酒店' WHERE id=38;
UPDATE hotel SET name='上海徐家汇美居酒店' WHERE id=39;
UPDATE hotel SET name='上海浦东机场云栖酒店' WHERE id=40;
UPDATE hotel SET name='上海苏河湾艺境酒店' WHERE id=41;
UPDATE hotel SET name='杭州钱江新城柏悦风尚酒店' WHERE id=42;
UPDATE hotel SET name='杭州武林广场美爵酒店' WHERE id=43;
UPDATE hotel SET name='杭州滨江互联网雅辰酒店' WHERE id=44;
UPDATE hotel SET name='杭州西溪湿地度假酒店' WHERE id=45;

UPDATE type SET room_type='标准间', `service`='含早 WIFI 24小时热水 标准间'
WHERE id IN (1,4,6,8,10,12) OR id BETWEEN 14 AND 52;
UPDATE type SET room_type='大床房', `service`='含早 WIFI 景观大床房'
WHERE id IN (2,5,7,9,11,13) OR id BETWEEN 77 AND 115;
UPDATE type SET room_type='套房', `service`='含早 WIFI 行政套房 管家服务'
WHERE id = 3 OR id BETWEEN 140 AND 178;

UPDATE pointshop SET product='50元房费抵扣券' WHERE id=1;
UPDATE pointshop SET product='100元房费抵扣券' WHERE id=2;
UPDATE pointshop SET product='免费升级房型券' WHERE id=3;
UPDATE pointshop SET product='酒店周边纪念品' WHERE id=4;

UPDATE evaluation SET statement='酒店环境很好，海景非常漂亮，服务态度也很棒！' WHERE id=1;
