-- 为已存在的 guest 表补充用户资料偏好字段。
ALTER TABLE guest
    ADD COLUMN mbti VARCHAR(16) DEFAULT NULL COMMENT 'MBTI 性格类型',
    ADD COLUMN city_preference VARCHAR(64) DEFAULT NULL COMMENT '城市偏好',
    ADD COLUMN room_type_preference VARCHAR(64) DEFAULT NULL COMMENT '房型偏好';
