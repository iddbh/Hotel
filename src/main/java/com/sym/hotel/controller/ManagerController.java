package com.sym.hotel.controller;

import com.sym.hotel.service.impl.ManagerServiceImp;
import com.sym.hotel.common.ResponseResult;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/manager")
@CrossOrigin(origins = "*")
public class ManagerController {
    @Autowired
    private ManagerServiceImp managerService;

    @PostMapping("/ChangeHotelInfo")
    public ResponseResult changeHotelInfo(@RequestParam("id") int id, @RequestParam("hotelId") int hotelId, @RequestParam("price") double price, @RequestParam("service") String service) {
        return managerService.changeHotelInfo(id, hotelId, price, service);
    }

    @GetMapping("/hotels")
    public ResponseResult myHotels() {
        return managerService.myHotels();
    }

    @PostMapping("/hotel/create")
    public ResponseResult createHotel(@RequestParam("name") String name,
                                      @RequestParam("province") String province,
                                      @RequestParam("city") String city) {
        return managerService.createHotel(name, province, city);
    }

    @PostMapping("/hotel/claim")
    public ResponseResult claimHotel(@RequestParam("hotelId") Integer hotelId) {
        return managerService.claimHotel(hotelId);
    }

    @GetMapping("/hotel/search")
    public ResponseResult searchHotelsForClaim(@RequestParam(value = "name", required = false) String name) {
        return managerService.searchHotelsForClaim(name);
    }

    @PostMapping("/hotel/update")
    public ResponseResult updateHotel(@RequestParam("hotelId") Integer hotelId,
                                      @RequestParam("name") String name,
                                      @RequestParam("province") String province,
                                      @RequestParam("city") String city) {
        return managerService.updateHotel(hotelId, name, province, city);
    }

    @PostMapping("/type/update")
    public ResponseResult updateRoomType(@RequestParam("hotelId") Integer hotelId,
                                         @RequestParam("typeId") Integer typeId,
                                         @RequestParam(value = "roomType", required = false) String roomType,
                                         @RequestParam("price") Double price,
                                         @RequestParam(value = "service", required = false) String service) {
        return managerService.updateRoomType(hotelId, typeId, roomType, price, service);
    }

    @PostMapping("/type/create")
    public ResponseResult createRoomType(@RequestParam("hotelId") Integer hotelId,
                                         @RequestParam("roomType") String roomType,
                                         @RequestParam("price") Double price,
                                         @RequestParam(value = "service", required = false) String service,
                                         @RequestParam(value = "roomStart", required = false) Integer roomStart,
                                         @RequestParam(value = "roomCount", required = false) Integer roomCount) {
        return managerService.createRoomType(hotelId, roomType, price, service, roomStart, roomCount);
    }

    @PostMapping("/room/create")
    public ResponseResult addRooms(@RequestParam("hotelId") Integer hotelId,
                                   @RequestParam("typeId") Integer typeId,
                                   @RequestParam(value = "roomStart", required = false) Integer roomStart,
                                   @RequestParam(value = "roomCount", required = false) Integer roomCount) {
        return managerService.addRooms(hotelId, typeId, roomStart, roomCount);
    }
}
