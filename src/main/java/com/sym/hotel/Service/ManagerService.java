package com.sym.hotel.service;

import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.entity.Record;

import java.util.List;

public interface ManagerService {
    ResponseResult changeHotelInfo(int id, int hotelId, double price, String service);

    List<Record> selectRecordInfo(int guestId, int startTime, int endTime);
}
