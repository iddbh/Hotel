package com.sym.hotel.service;

import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.entity.Guest;
import com.sym.hotel.entity.Manager;

public interface RegisterService {
    ResponseResult register(Guest guest);

    ResponseResult registerAsManager(Manager manager);
}
