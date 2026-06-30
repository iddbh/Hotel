package com.sym.hotel.service.impl;

import com.sym.hotel.service.LoginService;
import com.sym.hotel.util.JwtUtil;
import com.sym.hotel.util.RedisCache;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.mapper.GuestMapper;
import com.sym.hotel.entity.Guest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class LoginServiceImpl implements LoginService {

    private static final Logger log = LoggerFactory.getLogger(LoginServiceImpl.class);
    private static final int MAX_LOGIN_ATTEMPTS = 5;
    private static final int LOCKOUT_MINUTES = 15;

    @Autowired
    private AuthenticationManager authenticationManager;
    @Autowired
    private RedisCache redisCache;
    @Autowired
    private GuestMapper guestMapper;

    @Override
    public ResponseResult login(String username, String password) {
        try {
            String loginName = username == null ? "" : username.trim();
            if (loginName.isEmpty() || password == null || password.isEmpty()) {
                return new ResponseResult(400, "请输入用户名和密码");
            }

            // ① 检查是否被速率限制锁定
            String lockKey = "login:lock:" + loginName;
            if (redisCache.getCacheObject(lockKey) != null) {
                return new ResponseResult(429, "登录尝试过多，请 " + LOCKOUT_MINUTES + " 分钟后再试");
            }

            // ② Spring Security 认证
            UsernamePasswordAuthenticationToken authToken =
                new UsernamePasswordAuthenticationToken(loginName, password);
            Authentication authenticate = authenticationManager.authenticate(authToken);
            LoginGuest loginGuest = (LoginGuest) authenticate.getPrincipal();
            String userId = loginGuest.getGuest().getId().toString();

            // ③ 查询用户角色（root 字段："0"=住客，"1"=管理员）
            Guest guest = guestMapper.selectById(userId);
            String root = guest.getRoot();

            // ④ 生成 JWT + 存入 Redis 会话（7 天 TTL，与 JWT 一致）
            String jwt = JwtUtil.createJwt(userId);
            redisCache.setCacheObject("login:" + userId, loginGuest, 7, TimeUnit.DAYS);

            // ⑤ 清除登录失败计数
            String attemptKey = "login:attempt:" + loginName;
            redisCache.deleteObject(attemptKey);

            Map<String, String> result = new HashMap<>();
            result.put("token", jwt);
            result.put("root", root);
            return new ResponseResult(200, "登录成功", result);

        } catch (BadCredentialsException e) {
            // ⑥ 密码错误 → 记录失败次数，触发速率限制
            String loginName = username == null ? "" : username.trim();
            String lockKey = "login:lock:" + loginName;
            String attemptKey = "login:attempt:" + loginName;
            Integer attempts = redisCache.getCacheObject(attemptKey);
            int current = (attempts == null) ? 1 : attempts + 1;
            redisCache.setCacheObject(attemptKey, current, LOCKOUT_MINUTES, TimeUnit.MINUTES);

            if (current >= MAX_LOGIN_ATTEMPTS) {
                redisCache.setCacheObject(lockKey, "locked", LOCKOUT_MINUTES, TimeUnit.MINUTES);
                return new ResponseResult(429,
                    "密码错误 " + MAX_LOGIN_ATTEMPTS + " 次，账号已锁定 " + LOCKOUT_MINUTES + " 分钟");
            }
            return new ResponseResult(401,
                "用户名或密码错误（剩余尝试 " + (MAX_LOGIN_ATTEMPTS - current) + " 次）");

        } catch (DisabledException | LockedException e) {
            return new ResponseResult(403, "账号已被禁用或锁定");
        } catch (AuthenticationException e) {
            return new ResponseResult(401, "用户名或密码错误");
        } catch (Exception e) {
            log.error("登录服务异常", e);
            return new ResponseResult(500, "登录服务异常，请稍后重试");
        }
    }

    @Override
    public ResponseResult logout() {
        UsernamePasswordAuthenticationToken authentication =
            (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getPrincipal() == null) {
            return new ResponseResult(200, "已注销");
        }
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer id = loginGuest.getGuest().getId();
        redisCache.deleteObject("login:" + id);
        return new ResponseResult(200, "注销成功");
    }
}
