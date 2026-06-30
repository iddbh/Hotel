package com.sym.hotel.service;

import com.sym.hotel.common.ResponseResult;

public interface LoginService {
    ResponseResult login(String username, String password);

    ResponseResult logout();
}
