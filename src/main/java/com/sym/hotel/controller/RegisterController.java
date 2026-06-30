package com.sym.hotel.controller;

import com.sym.hotel.service.RegisterService;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.entity.Guest;
import com.sym.hotel.entity.Manager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

/**
 * 注册控制器。
 * 修改 #4：删除 /user/register/verify 发送验证码接口，注册接口不再需要 code 参数。
 */
@RestController
@CrossOrigin
public class RegisterController {

    @Autowired
    private RegisterService registerService;

    /**
     * 注册住客（无需验证码）
     * POST /user/register/set
     * Body: Guest JSON
     */
    @PostMapping("/user/register/set")
    public ResponseResult register(@RequestBody Guest guest) {
        return registerService.register(guest);
    }

    /**
     * 注册管理员
     * POST /user/manager
     * Body: Manager JSON
     */
    @PostMapping("/user/manager")
    public ResponseResult registerAsManager(@RequestBody Manager manager) {
        return registerService.registerAsManager(manager);
    }
}
