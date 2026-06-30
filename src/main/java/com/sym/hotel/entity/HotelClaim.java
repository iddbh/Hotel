package com.sym.hotel.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@AllArgsConstructor
@NoArgsConstructor
@TableName("hotel_claim")
public class HotelClaim {
    @TableId(type = IdType.AUTO)
    private Integer id;
    private Integer hotelId;
    private Integer guestId;
    private Date createdAt;
}
