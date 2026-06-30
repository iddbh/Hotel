package com.sym.hotel.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.github.yulichang.wrapper.MPJLambdaWrapper;
import com.sym.hotel.service.HotelService;
import com.sym.hotel.util.RedisCache;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.mapper.*;
import com.sym.hotel.entity.*;
import com.sym.hotel.entity.Record;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;

import org.springframework.transaction.annotation.Transactional;

@Service
public class HotelServiceImpl implements HotelService {
    @Autowired
    RoomMapper roomMapper;
    @Autowired
    HotelMapper hotelMapper;
    @Autowired
    LocationMapper locationMapper;
    @Autowired
    RecordMapper recordMapper;
    @Autowired
    AccountTransactionMapper accountTransactionMapper;
    @Autowired
    TypeMapper typeMapper;
    @Autowired
    GuestMapper guestMapper;
    @Autowired
    PointshopMapper pointshopMapper;
    @Autowired
    CollectTableMapper collectTableMapper;
    @Autowired
    EvaluationMapper evaluationMapper;
    @Autowired
    RedisCache redisCache;

    public Map selectUserInfo(Integer userId) {
        //Token:userId
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, userId));
        Map<String, Number> userInfo = new HashMap<>();
        userInfo.put("userId", userId);
        userInfo.put("balance", guest.getBalance());
        userInfo.put("Integral", guest.getIntegral());
        return userInfo;
    }

    /**
     * Book a room with Redis lock and database transaction protection.
     */
    @Override
    @Transactional
    public ResponseResult book(Integer roomNum, Integer hotelId, Integer roomTypeId, Date start, Date end) {
        if (roomNum == null || hotelId == null || roomTypeId == null) {
            return new ResponseResult(400, "????????");
        }
        if (!end.after(start)) {
            return new ResponseResult(400, "????????????");
        }
        // 1. è·åå½åç¨æ·
        UsernamePasswordAuthenticationToken authentication =
            (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();

        // 2. æ¥åºæ¿é´
        Room room = roomMapper.selectOne(
            new MPJLambdaWrapper<Room>().selectAll(Room.class)
                .eq(Room::getRoomNum, roomNum)
                .eq(roomTypeId != null, Room::getRoomTypeId, roomTypeId)
                .leftJoin(Type.class, Type::getId, Room::getRoomTypeId)
                .eq(Type::getHotelId, hotelId));
        if (Objects.isNull(room)) {
            return new ResponseResult(200, "ok", "?????");
        }
        Integer roomId = room.getId();

        // 3. Redis åå¸å¼é ââ?ææ¿é´ç²åº¦ä¸²è¡ååæä½?
        String lockKey = "lock:book:room:" + roomId;
        boolean locked = redisCache.tryLock(lockKey, 10, TimeUnit.SECONDS);
        if (!locked) {
            return new ResponseResult(200, "ok", "ç³»ç»ç¹å¿ï¼è¯·ç¨åéè¯");
        }

        try {
            // 4. æ¶é´å²çªæ£æµï¼åºé´éå å¤å®ï¼ä¸ä¸ªæ¡ä»¶è¦çåç§éå æ¨¡å¼ï¼
            List<Record> selectedRecord = recordMapper.selectList(
                new MPJLambdaWrapper<Record>().selectAll(Record.class)
                    .eq(Record::getRoomId, roomId)
                    .and(x -> x
                        .lt(Record::getBookStartTime, end).ge(Record::getBookEndTime, end)
                        .or(e -> e.le(Record::getBookStartTime, start)
                                  .gt(Record::getBookEndTime, start))
                        .or(e -> e.gt(Record::getBookStartTime, start)
                                  .lt(Record::getBookEndTime, end))));
            if (!selectedRecord.isEmpty()) {
                return new ResponseResult(200, "ok", "时间冲突");
            }

            // 5. 扣款并增加积分
            Integer selectedRoomTypeId = room.getRoomTypeId();
            Type type = typeMapper.selectOne(
                new LambdaQueryWrapper<Type>().eq(Type::getId, selectedRoomTypeId));
            Guest guest = guestMapper.selectOne(
                new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
            long days = Math.max(1, (end.getTime() - start.getTime()) / 1000 / 3600 / 24);
            double payAmount = type.getPrice() * days;
            if (guest.getBalance() < payAmount) {
                return new ResponseResult(200, "ok", "余额不足，请先充值");
            }
            double nowBalance = guest.getBalance() - payAmount;
            double nowIntegral = guest.getIntegral() + payAmount;

            // Insert the booking record; the database unique constraint is the final guard.
            Record record = new Record();
            record.setGuestId(guestId);
            record.setRoomId(roomId);
            record.setBookStartTime(start);
            record.setBookEndTime(end);
            recordMapper.insert(record);

            guestMapper.update(guest,
                new LambdaUpdateWrapper<Guest>()
                    .eq(Guest::getId, guestId)
                    .set(Guest::getBalance, nowBalance)
                    .set(Guest::getIntegral, nowIntegral));
            saveAccountTransaction(guestId, "CONSUME", -payAmount, nowBalance, record.getId(),
                "???????" + type.getRoomType() + "???" + roomNum + "?" + days + "?");
            Map<String, Object> data = new HashMap<>();
            data.put("recordId", record.getId());
            data.put("hotelId", hotelId);
            data.put("roomTypeId", selectedRoomTypeId);
            data.put("roomType", type.getRoomType());
            data.put("roomNum", roomNum);
            data.put("nights", days);
            data.put("payAmount", payAmount);
            data.put("earnedIntegral", payAmount);
            data.put("balance", nowBalance);
            data.put("integral", nowIntegral);
            return new ResponseResult(200, "???????????????", data);
        } finally {
            // 7. æ è®ºå¦ä½é½è¦éæ¾éï¼é²æ­¢æ­»éï¼?
            redisCache.releaseLock(lockKey);
        }
    }

    @Override
    public ResponseResult hotelsOfCity(String location, String name) {
        if (location == null || !location.contains(",")) {
            return new ResponseResult(400, "ç®çå°æ ¼å¼ä¸æ­£ç¡®");
        }
        String[] parts = location.split(",", 2);
        String province = parts[0].trim();
        String city = parts[1].trim();

        MPJLambdaWrapper<Hotel> hotelQuery = new MPJLambdaWrapper<Hotel>()
                .selectAll(Hotel.class)
                .leftJoin(Location.class, Location::getId, Hotel::getLocationId)
                .eq(Location::getCity, city)
                .eq(Location::getProvince, province);
        if (name != null && !name.trim().isEmpty()) {
            hotelQuery.like(Hotel::getName, name.trim());
        }

        List<Hotel> allHotelsOfCity = hotelMapper.selectJoinList(Hotel.class, hotelQuery);
        if (allHotelsOfCity.isEmpty()) {
            return new ResponseResult(200, "????????");
        }
        List<Map<String, Object>> hotels = new LinkedList<>();
        for (Hotel hotel : allHotelsOfCity) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", hotel.getId());
            item.put("name", hotel.getName());
            hotels.add(item);
        }
        return new ResponseResult(200, "OK", hotels);
    }

    public ResponseResult cancelOrder(int recordId) {
        recordMapper.deleteById(recordId);
        return new ResponseResult(200, "ok", "å é¤æå");
    }

    @Override
    public ResponseResult hotelSummariesOfCity(String location, String name) {
        if (location == null || !location.contains(",")) {
            return new ResponseResult(400, "ç®çå°æ ¼å¼ä¸æ­£ç¡®");
        }
        String[] parts = location.split(",", 2);
        String province = parts[0].trim();
        String city = parts[1].trim();

        MPJLambdaWrapper<Hotel> hotelQuery = new MPJLambdaWrapper<Hotel>()
            .selectAll(Hotel.class)
            .leftJoin(Location.class, Location::getId, Hotel::getLocationId)
            .eq(Location::getCity, city)
            .eq(Location::getProvince, province);
        if (name != null && !name.trim().isEmpty()) {
            hotelQuery.like(Hotel::getName, name.trim());
        }

        List<Hotel> hotelList = hotelMapper.selectJoinList(Hotel.class, hotelQuery);
        if (hotelList.isEmpty()) {
            return new ResponseResult(200, "????????", new ArrayList<>());
        }

        List<Integer> hotelIds = new ArrayList<>();
        for (Hotel hotel : hotelList) {
            hotelIds.add(hotel.getId());
        }

        List<Type> allTypes = typeMapper.selectList(new LambdaQueryWrapper<Type>()
            .in(Type::getHotelId, hotelIds)
            .orderByAsc(Type::getPrice));
        Map<Integer, List<Type>> typesByHotel = new HashMap<>();
        for (Type type : allTypes) {
            typesByHotel.computeIfAbsent(type.getHotelId(), key -> new ArrayList<>()).add(type);
        }

        List<Map<String, Object>> summaries = new ArrayList<>();
        for (Hotel hotel : hotelList) {
            List<Type> types = typesByHotel.getOrDefault(hotel.getId(), new ArrayList<>());
            Double minPrice = null;
            List<String> roomTypeNames = new ArrayList<>();
            String serviceSummary = "";
            for (Type type : types) {
                if (minPrice == null || type.getPrice() < minPrice) {
                    minPrice = type.getPrice();
                }
                if (type.getRoomType() != null && !roomTypeNames.contains(type.getRoomType())) {
                    roomTypeNames.add(type.getRoomType());
                }
                if (serviceSummary.isEmpty() && type.getService() != null) {
                    serviceSummary = type.getService();
                }
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", hotel.getId());
            item.put("name", hotel.getName());
            item.put("province", province);
            item.put("city", city);
            item.put("types", types);
            item.put("typeCount", types.size());
            item.put("roomTypeSummary", String.join(" / ", roomTypeNames));
            item.put("minPrice", minPrice);
            item.put("serviceSummary", serviceSummary);
            summaries.add(item);
        }
        return new ResponseResult(200, "OK", summaries);
    }

    public ResponseResult modifyOrder(Record record) {

        return new ResponseResult(200, "ok", "????");
    }

    @Override
    public List<Type> hotelInfo(Hotel hotel) {
        int hotelId = hotel.getId();
        LambdaQueryWrapper<Type> typeLambdaQueryWrapper = new LambdaQueryWrapper<Type>().eq(Type::getHotelId, hotelId);
        List<Type> allTypeOfHotel = typeMapper.selectList(typeLambdaQueryWrapper);
        return allTypeOfHotel;
    }

    @Override
    public ResponseResult hotelProfile(Hotel hotel) {
        Hotel selectedHotel = hotelMapper.selectById(hotel.getId());
        if (selectedHotel == null) {
            return new ResponseResult(404, "?????");
        }
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", selectedHotel.getId());
        profile.put("name", selectedHotel.getName());
        profile.put("locationId", selectedHotel.getLocationId());
        return new ResponseResult(200, "OK", profile);
    }

    public ResponseResult pointShopping(int id) {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        Double integral = guest.getIntegral();
        Pointshop goods = pointshopMapper.selectOne(new LambdaQueryWrapper<Pointshop>().eq(Pointshop::getId, id));
        if (goods.getIntegral() > integral) {
            return new ResponseResult(200, "ok", "ç§¯åä½é¢ä¸è¶³");
        }
        double left = integral - goods.getIntegral();
        guestMapper.update(guest, new LambdaUpdateWrapper<Guest>().eq(Guest::getId, guestId).set(Guest::getIntegral, left));
        return new ResponseResult(200, "ok", "æåè´­ä¹°");
    }

    public ResponseResult pointShopItems() {
        List<Pointshop> goods = pointshopMapper.selectList(new LambdaQueryWrapper<Pointshop>().orderByAsc(Pointshop::getIntegral));
        return new ResponseResult(200, "æ¥è¯¢æå", goods);
    }

    @Transactional
    public ResponseResult topUp(double money) {
        if (money <= 0) {
            return new ResponseResult(400, "????????0");
        }
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        double balanceAfter = guest.getBalance() + money;
        guestMapper.update(guest, new LambdaUpdateWrapper<Guest>().eq(Guest::getId, guestId).set(Guest::getBalance, balanceAfter));
        saveAccountTransaction(guestId, "RECHARGE", money, balanceAfter, null, "????");
        Map<String, Object> data = new HashMap<>();
        data.put("amount", money);
        data.put("balance", balanceAfter);
        return new ResponseResult(200, "????", data);
    }

    public ResponseResult accountTransactions() {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        List<AccountTransaction> transactions = accountTransactionMapper.selectList(
            new LambdaQueryWrapper<AccountTransaction>()
                .eq(AccountTransaction::getGuestId, guestId)
                .orderByDesc(AccountTransaction::getCreatedAt)
                .orderByDesc(AccountTransaction::getId)
                .last("LIMIT 50"));
        return new ResponseResult(200, "æ¥è¯¢æå", transactions);
    }

    private void saveAccountTransaction(Integer guestId, String transactionType, Double amount,
                                        Double balanceAfter, Integer recordId, String description) {
        AccountTransaction transaction = new AccountTransaction();
        transaction.setGuestId(guestId);
        transaction.setTransactionType(transactionType);
        transaction.setAmount(amount);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setRecordId(recordId);
        transaction.setDescription(description);
        transaction.setCreatedAt(new Date());
        accountTransactionMapper.insert(transaction);
    }

    public double lookUpMoney() {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        return guest.getBalance();
    }

    public ResponseResult collect(int id) {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        Collecttable collectTable = collectTableMapper.selectOne(new LambdaQueryWrapper<Collecttable>().eq(Collecttable::getGuestId, guestId).eq(Collecttable::getHotelId, id));
        if (Objects.isNull(collectTable)) {
            Collecttable collectTable1 = new Collecttable();
            collectTable1.setHotelId(id);
            collectTable1.setGuestId(guestId);
            collectTable1.setStatus(1);
            collectTableMapper.insert(collectTable1);
            return new ResponseResult(200, "ok", "???");
        } else {
            Integer status = collectTable.getStatus();
            if (status == 1) {
                collectTableMapper.update(collectTable, new LambdaUpdateWrapper<Collecttable>().eq(Collecttable::getGuestId, guestId).eq(Collecttable::getHotelId, id).set(Collecttable::getStatus, 0));
                return new ResponseResult(200, "ok", "?????");
            } else {
                collectTableMapper.update(collectTable, new LambdaUpdateWrapper<Collecttable>().eq(Collecttable::getGuestId, guestId).eq(Collecttable::getHotelId, id).set(Collecttable::getStatus, 1));
                return new ResponseResult(200, "ok", "???");
            }
        }
    }

    public List<Integer> showStars() {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        List<Collecttable> collectTables = collectTableMapper.selectList(new LambdaQueryWrapper<Collecttable>().eq(Collecttable::getGuestId, guestId).eq(Collecttable::getStatus, 1));
        List<Integer> idList = new ArrayList<>();
        for (Collecttable c : collectTables) {
            idList.add(c.getHotelId());
        }
        return idList;
    }

    public String evaluate(String statement, String picture, String score, String video, int recordId) {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Record record = recordMapper.selectOne(new LambdaQueryWrapper<Record>().eq(Record::getId, recordId));
        Room room = roomMapper.selectOne(new LambdaQueryWrapper<Room>().eq(Room::getId, record.getRoomId()));
        Type type = typeMapper.selectOne(new LambdaQueryWrapper<Type>().eq(Type::getId, room.getRoomTypeId()));
        int hotelId = type.getHotelId();
        Evaluation evaluation = new Evaluation();
        evaluation.setHotelId(hotelId);
        evaluation.setGuestId(guestId);
        evaluation.setPicture(picture);
        evaluation.setVideo(video);
        evaluation.setScore(Double.parseDouble(score));
        evaluation.setRecordId(recordId);
        evaluation.setStatement(statement);
        evaluationMapper.insert(evaluation);
        return "????";
    }

    public List<Map<String, String>> showEvaluation(int hotelId) {
        ArrayList<Map<String, String>> maps = new ArrayList<>();
        List<Evaluation> evaluations = evaluationMapper.selectList(new LambdaQueryWrapper<Evaluation>().eq(Evaluation::getHotelId, hotelId));
        for (Evaluation e : evaluations) {
            Record record = recordMapper.selectOne(new LambdaQueryWrapper<Record>().eq(Record::getId, e.getRecordId()));
            Map<String, String> stringStringMap = new HashMap<>();
            String temp1 = "";
            String temp2 = "";
            if (record.getBookStartTime().getMonth() + 1 >= 10) {
                temp1 = "-";
            } else {
                temp1 = "-0";
            }
            if (record.getBookStartTime().getDate() >= 10) {
                temp2 = "-";
            } else {
                temp2 = "-0";
            }
            stringStringMap.put("startTime", (record.getBookStartTime().getYear() + 1900) + temp1 + (record.getBookStartTime().getMonth() + 1) + temp2 + record.getBookStartTime().getDate());
            if (record.getBookEndTime().getMonth() + 1 >= 10) {
                temp1 = "-";
            } else {
                temp1 = "-0";
            }
            if (record.getBookEndTime().getDate() >= 10) {
                temp2 = "-";
            } else {
                temp2 = "-0";
            }
            stringStringMap.put("endTime", (record.getBookEndTime().getYear() + 1900) + temp1 + (record.getBookEndTime().getMonth() + 1) + temp2 + record.getBookEndTime().getDate());
            Room room = roomMapper.selectOne(new LambdaQueryWrapper<Room>().eq(Room::getId, record.getRoomId()));
            stringStringMap.put("roomNum", room.getRoomNum().toString());
            stringStringMap.put("hotelId", e.getHotelId().toString());
            Hotel hotel = hotelMapper.selectById(e.getHotelId());
            Guest guest = guestMapper.selectById(e.getGuestId());
            stringStringMap.put("hotelName", hotel == null ? "" : hotel.getName());
            stringStringMap.put("guestName", guest == null ? "" : guest.getName());
            stringStringMap.put("statement", e.getStatement());
            stringStringMap.put("picture", e.getPicture());
            stringStringMap.put("score", e.getScore().toString());
            stringStringMap.put("video", e.getVideo());
            stringStringMap.put("guestId", e.getGuestId().toString());
            stringStringMap.put("record", e.getRecordId().toString());
            maps.add(stringStringMap);
        }
        return maps;
    }

    public double lookUpIntegral() {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        Integer guestId = loginGuest.getGuest().getId();
        Guest guest = guestMapper.selectOne(new LambdaQueryWrapper<Guest>().eq(Guest::getId, guestId));
        return guest.getIntegral();
    }
}
