package com.sym.hotel.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.sym.hotel.service.RegisterService;
import com.sym.hotel.util.JwtUtil;
import com.sym.hotel.util.RedisCache;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.mapper.GuestMapper;
import com.sym.hotel.mapper.ManagerMapper;
import com.sym.hotel.entity.Guest;
import com.sym.hotel.entity.Manager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/**
 * 注册服务实现。
 * 修改 #4：删除 sendCode() + 验证码校验逻辑，注册无需验证码直接入库。
 */
@Service
public class RegisterServiceImpl implements RegisterService {

    private static final Pattern EMAIL_PATTERN =
        Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    @Autowired
    private GuestMapper guestMapper;
    @Autowired
    private RedisCache redisCache;
    @Autowired
    private ManagerMapper managerMapper;
    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    // ==================== 注册住客 ====================

    @Override
    public ResponseResult register(Guest guest) {
        // ① 输入校验
        ResponseResult validateError = validateGuest(guest);
        if (validateError != null) return validateError;

        // ② 检查用户名是否已存在
        Guest existByName = guestMapper.selectOne(
            new LambdaQueryWrapper<Guest>().eq(Guest::getName, guest.getName()));
        if (existByName != null) {
            return new ResponseResult(400, "用户名已存在");
        }
        // ③ 检查邮箱是否已占用
        Guest existByEmail = guestMapper.selectOne(
            new LambdaQueryWrapper<Guest>().eq(Guest::getEmail, guest.getEmail()));
        if (existByEmail != null) {
            return new ResponseResult(400, "该邮箱已被注册");
        }

        // ④ 密码加密
        String encodedPwd = passwordEncoder.encode(guest.getPassword());
        guest.setPassword(encodedPwd);
        // 设置默认值
        if (guest.getRoot() == null) guest.setRoot("0");
        if (guest.getBalance() == null) guest.setBalance(0.0);
        if (guest.getIntegral() == null) guest.setIntegral(0.0);

        // ⑤ 写入数据库
        guestMapper.insert(guest);

        // ⑥ 自动登录：生成 JWT + 存入 Redis（7 天 TTL）
        String userId = guest.getId().toString();
        String jwt = JwtUtil.createJwt(userId);
        Guest justSaved = guestMapper.selectById(userId);
        List<String> permissions = "1".equals(justSaved.getRoot())
            ? List.of("admin")
            : List.of("guest");
        LoginGuest loginGuest = new LoginGuest(justSaved, permissions);
        redisCache.setCacheObject("login:" + userId, loginGuest, 7, TimeUnit.DAYS);

        Map<String, Object> data = new HashMap<>();
        data.put("token", jwt);
        data.put("root", justSaved.getRoot());
        return new ResponseResult(200, "注册成功", data);
    }

    // ==================== 注册管理员 ====================

    @Override
    public ResponseResult registerAsManager(Manager manager) {
        Manager exist = managerMapper.selectOne(
            new LambdaQueryWrapper<Manager>().eq(Manager::getName, manager.getName()));
        if (exist != null) {
            return new ResponseResult(400, "用户名已存在");
        }
        String encodedPwd = passwordEncoder.encode(manager.getPassword());
        manager.setPassword(encodedPwd);
        managerMapper.insert(manager);

        String managerId = manager.getId().toString();
        String jwt = JwtUtil.createJwt(managerId);
        redisCache.setCacheObject("login:" + managerId, manager, 7, TimeUnit.DAYS);
        return new ResponseResult(200, "注册成功", Map.of("token", jwt));
    }

    // ==================== 输入校验 ====================

    private ResponseResult validateGuest(Guest guest) {
        if (guest == null) {
            return new ResponseResult(400, "用户信息不能为空");
        }
        String name = guest.getName();
        if (name == null || name.trim().length() < 2 || name.trim().length() > 32) {
            return new ResponseResult(400, "用户名需 2-32 个字符");
        }
        String password = guest.getPassword();
        if (password == null || password.length() < 6) {
            return new ResponseResult(400, "密码至少 6 位");
        }
        String email = guest.getEmail();
        if (email == null || !EMAIL_PATTERN.matcher(email).matches()) {
            return new ResponseResult(400, "邮箱格式不正确");
        }
        return null;  // 校验通过
    }
}
