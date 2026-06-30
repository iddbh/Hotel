package com.sym.hotel.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/**
 * 营业额分析 VO
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Analyse {
    private Date day;
    private int hotelId;
    private double money;
}
