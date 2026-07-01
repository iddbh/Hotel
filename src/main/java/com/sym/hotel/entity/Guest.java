package com.sym.hotel.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Guest {
    @TableId(type = IdType.AUTO)
    private Integer id;
    private String name;
    private String password;
    private String email;
    private String root;
    private Double balance;
    private Double integral;
    private String nickname;
    private String avatarUrl;
    private String bio;
    private String gender;
    private String birthday;
    private String mbti;
    private String cityPreference;
    private String roomTypePreference;
    private String travelTags;
    private String hotelStylePreference;
    private String budgetPreference;
    private String companionPreference;
}
