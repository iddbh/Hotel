package com.sym.hotel.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/**
 * 预订记录返回 VO
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ReturnRecord {
    private Integer guestId;
    private Integer roomId;
    private double price;
    private String roomType;
    private int hotelId;
    private String hotelName;
    private Date bookStartTime;
    private Date bookEndTime;
    private int recordId;
    private boolean isOver;
    private int roomName;
}
