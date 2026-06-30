package com.sym.hotel.bootstrap;

import com.sym.hotel.mapper.RoomMapper;
import com.sym.hotel.entity.Room;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 测试数据初始化（仅开发环境使用）。
 * 原位置 Service/imp/addData.java，迁移至 bootstrap 包以明确职责。
 */
@Service
public class DataInitializer {
    @Autowired
    RoomMapper roomMapper;

    public void add() {
        int index = 69;
        for (int i = 1; i <= 4; i++) {
            Room room = new Room();
            room.setRoomTypeId(i);
            for (int j = 1; j <= 3; j++) {
                room.setId(index);
                index += 1;
                room.setRoomNum(200 + j);
                roomMapper.insert(room);
            }
        }
    }
}
