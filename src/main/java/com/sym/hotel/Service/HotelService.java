package com.sym.hotel.service;

import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.entity.Hotel;
import com.sym.hotel.entity.Record;
import com.sym.hotel.entity.Type;

import java.util.Date;
import java.util.List;
import java.util.Map;

public interface HotelService {
    ResponseResult book(Integer roomNum, Integer hotelId, Integer roomTypeId, Date start, Date end);

    ResponseResult hotelsOfCity(String location, String name);

    ResponseResult hotelSummariesOfCity(String location, String name);

    ResponseResult hotelSummariesOfCity(String province, String city, String name, String sortField, String sortOrder);

    List<Type> hotelInfo(Hotel hotel);

    ResponseResult hotelProfile(Hotel hotel);

    ResponseResult cancelOrder(int recordId);

    ResponseResult modifyOrder(Record record);

    ResponseResult topUp(double money);

    ResponseResult accountTransactions();

    ResponseResult pointShopping(int id);

    ResponseResult pointShopItems();

    ResponseResult collect(int hotelId);

    double lookUpMoney();

    List<Integer> showStars();

    String evaluate(String statement, String picture, String score, String video, int recordId);

    ResponseResult replyEvaluation(Integer parentId, String statement);

    List<Map<String, String>> showEvaluation(int hotelId);

    ResponseResult myEvaluations();

    double lookUpIntegral();
}
