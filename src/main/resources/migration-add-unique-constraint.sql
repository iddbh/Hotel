-- ============================================
-- 迁移脚本：为已有数据库添加并发安全约束
-- 如果 record 表已存在，执行此脚本
-- ============================================

USE hotel_system;

-- 添加唯一约束：防超卖兜底
-- 同一房间的同一起住日期不能重复预订
ALTER TABLE record ADD UNIQUE INDEX uk_room_start (room_id, book_start_time);

-- 说明：
-- 这是并发安全的最后一道防线。即使 Redis 锁失效、
-- 或者 @Transactional 未覆盖的场景下发生竞态条件，
-- 数据库层面会拒绝插入重复的 (room_id, book_start_time)，
-- 抛出 DuplicateKeyException，防止双重预订。
