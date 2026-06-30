package com.sym.hotel.controller;

import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.sym.hotel.service.LoginService;
import com.sym.hotel.util.RedisCache;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.mapper.GuestMapper;
import com.sym.hotel.entity.Guest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
@CrossOrigin
public class LoginController {
    @Autowired
    private LoginService loginService;
    @Autowired
    private GuestMapper guestMapper;
    @Autowired
    private RedisCache redisCache;

    

    @PostMapping("/user/login")
    public ResponseResult Login(@RequestParam("username") String username,@RequestParam("password") String password){
        return loginService.login(username, password);
    }
    @RequestMapping("/user/logout")
    public ResponseResult Logout(){
        return loginService.logout();
    }

    @GetMapping("/user/me")
    public ResponseResult currentUser(){
        LoginGuest loginGuest = getLoginGuest();
        if (loginGuest == null) {
            return new ResponseResult(401, "用户未登录");
        }
        Guest guest = guestMapper.selectById(loginGuest.getGuest().getId());
        if (guest == null) {
            return new ResponseResult(404, "用户不存在");
        }
        return new ResponseResult(200, "查询成功", buildProfile(guest));
    }

    @PutMapping("/user/profile")
    public ResponseResult updateProfile(@RequestBody Guest guest){
        LoginGuest loginGuest = getLoginGuest();
        if (loginGuest == null) {
            return new ResponseResult(401, "用户未登录");
        }
        Integer id = loginGuest.getGuest().getId();
        guestMapper.update(null, new LambdaUpdateWrapper<Guest>()
                .eq(Guest::getId, id)
                .set(Guest::getEmail, trimToNull(guest.getEmail()))
                .set(Guest::getMbti, trimToNull(guest.getMbti()))
                .set(Guest::getCityPreference, trimToNull(guest.getCityPreference()))
                .set(Guest::getRoomTypePreference, trimToNull(guest.getRoomTypePreference())));

        Guest updatedGuest = guestMapper.selectById(id);
        List<String> permissions = "1".equals(updatedGuest.getRoot())
                ? List.of("admin")
                : List.of("guest");
        redisCache.setCacheObject("login:" + id, new LoginGuest(updatedGuest, permissions), 7, TimeUnit.DAYS);
        return new ResponseResult(200, "保存成功", buildProfile(updatedGuest));
    }

    private LoginGuest getLoginGuest() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginGuest)) {
            return null;
        }
        return (LoginGuest) authentication.getPrincipal();
    }

    private Map<String, Object> buildProfile(Guest guest) {
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", guest.getId());
        profile.put("name", guest.getName());
        profile.put("email", guest.getEmail());
        profile.put("root", guest.getRoot());
        profile.put("balance", guest.getBalance());
        profile.put("integral", guest.getIntegral());
        profile.put("mbti", guest.getMbti());
        profile.put("cityPreference", guest.getCityPreference());
        profile.put("roomTypePreference", guest.getRoomTypePreference());
        return profile;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
