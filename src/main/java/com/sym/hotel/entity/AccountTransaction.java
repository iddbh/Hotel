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
@TableName("account_transaction")
public class AccountTransaction {
    @TableId(type = IdType.AUTO)
    private Integer id;
    private Integer guestId;
    private String transactionType;
    private Double amount;
    private Double balanceAfter;
    private Integer recordId;
    private String description;
    private Date createdAt;
}
