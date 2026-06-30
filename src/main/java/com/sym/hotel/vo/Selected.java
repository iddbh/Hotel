package com.sym.hotel.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/**
 * 订单查询结果 VO
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Selected {
    private int recordId;
    private int guestId;
    private int roomNum;
    private Date startTime;
    private Date endTime;
    private double price;
    private boolean isOver;
}
