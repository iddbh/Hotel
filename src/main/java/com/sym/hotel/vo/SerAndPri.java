package com.sym.hotel.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 房型服务与价格 VO
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SerAndPri {
    private String service;
    private double price;
    private boolean isOver;
}
