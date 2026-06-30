package com.sym.hotel.controller;

import com.sym.hotel.service.HotelService;

import com.sym.hotel.service.HotelService;
import com.sym.hotel.service.impl.GuestService;
import com.sym.hotel.service.impl.MessageService;
import com.sym.hotel.common.ResponseResult;

import com.sym.hotel.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.text.DateFormat;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/guest")
@CrossOrigin
public class HotelController {
    @Autowired
    private HotelService hotelService;
    @Autowired
    private GuestService guestService;

//    @PostMapping("/book")
//    public ResponseResult Book(@RequestParam("room") Integer roomId, @RequestParam("startTime") String start,@RequestParam("endTime") String end) throws ParseException {
//        DateFormat fmt =new SimpleDateFormat("yyyy-MM-dd");
//        Date startTime = fmt.parse(start);
//        Date endTime = fmt.parse(end);
//        return hotelService.book(roomId,startTime,endTime);
//    }
    @PostMapping("/selectHotel")
    public ResponseResult hotelsOfCity(@RequestParam("local") String location,@RequestParam("name") String name){
        return hotelService.hotelsOfCity(location,name);
    }

    @PostMapping("/selectHotelSummaries")
    public ResponseResult hotelSummariesOfCity(@RequestParam("local") String location,
                                               @RequestParam(value = "name", required = false) String name) {
        return hotelService.hotelSummariesOfCity(location, name);
    }
    @PostMapping("/selectRoom")
    public List<Integer> hotelInMoneyRange(@RequestParam("hotel") Integer hotelId,@RequestParam("minMoney") Double minMoney, @RequestParam("maxMoney") Double maxMoney,
                                        @RequestParam("startTime") String startTime, @RequestParam("endTime") String endTime) throws ParseException {
        DateFormat fmt =new SimpleDateFormat("yyyy-MM-dd");
        Date start = fmt.parse(startTime);
        Date end = fmt.parse(endTime);
        return guestService.selectRoom(hotelId,minMoney,maxMoney,start,end);

    }
    @PostMapping("hotelInfo")
    public List<Type> hotelInfo(@RequestBody Hotel hotel){
        return hotelService.hotelInfo(hotel);
    }

    @PostMapping("hotelProfile")
    public ResponseResult hotelProfile(@RequestBody Hotel hotel) {
        return hotelService.hotelProfile(hotel);
    }

    @PostMapping("roomsByType")
    public List<Integer> roomsByType(@RequestParam("typeId") Integer typeId,
                                     @RequestParam("startTime") String startTime,
                                     @RequestParam("endTime") String endTime) throws ParseException {
        DateFormat fmt =new SimpleDateFormat("yyyy-MM-dd");
        Date start = fmt.parse(startTime);
        Date end = fmt.parse(endTime);
        return guestService.selectRoomByType(typeId, start, end);
    }

}
