package com.sym.hotel.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.mapper.HotelClaimMapper;
import com.sym.hotel.mapper.HotelMapper;
import com.sym.hotel.mapper.LocationMapper;
import com.sym.hotel.mapper.RecordMapper;
import com.sym.hotel.mapper.RoomMapper;
import com.sym.hotel.mapper.TypeMapper;
import com.sym.hotel.entity.Hotel;
import com.sym.hotel.entity.HotelClaim;
import com.sym.hotel.entity.Location;
import com.sym.hotel.entity.Record;
import com.sym.hotel.entity.Room;
import com.sym.hotel.entity.Type;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class ManagerServiceImp {
    @Autowired
    private TypeMapper typeMapper;
    @Autowired
    private LocationMapper locationMapper;
    @Autowired
    private HotelMapper hotelMapper;
    @Autowired
    private RoomMapper roomMapper;
    @Autowired
    private RecordMapper recordMapper;
    @Autowired
    private HotelClaimMapper hotelClaimMapper;

    public ResponseResult changeHotelInfo(int id, int hotelId, double price, String message) {
        return updateRoomType(hotelId, id, null, price, message);
    }

    public ResponseResult myHotels() {
        LoginGuest admin = requireAdmin();
        if (admin == null) {
            return new ResponseResult(403, "仅管理员可以查看旗下酒店");
        }

        List<HotelClaim> claims = hotelClaimMapper.selectList(new LambdaQueryWrapper<HotelClaim>()
            .eq(HotelClaim::getGuestId, admin.getGuest().getId())
            .orderByDesc(HotelClaim::getCreatedAt));
        List<Map<String, Object>> hotels = new ArrayList<>();
        for (HotelClaim claim : claims) {
            Hotel hotel = hotelMapper.selectById(claim.getHotelId());
            if (hotel == null) {
                continue;
            }
            hotels.add(buildHotelDashboard(hotel, claim));
        }
        return new ResponseResult(200, "查询成功", hotels);
    }

    @Transactional
    public ResponseResult createHotel(String name, String province, String city) {
        LoginGuest admin = requireAdmin();
        if (admin == null) {
            return new ResponseResult(403, "仅管理员可以新建酒店");
        }
        if (isBlank(name) || isBlank(province) || isBlank(city)) {
            return new ResponseResult(400, "酒店名称、省份和城市不能为空");
        }

        Location location = findOrCreateLocation(province, city);
        Hotel hotel = new Hotel();
        hotel.setName(name.trim());
        hotel.setLocationId(location.getId());
        hotelMapper.insert(hotel);
        createDefaultRooms(hotel.getId());
        HotelClaim claim = saveClaim(hotel.getId(), admin.getGuest().getId());

        return new ResponseResult(200, "酒店新建成功，已自动申领", buildHotelDashboard(hotel, claim));
    }

    public ResponseResult claimHotel(Integer hotelId) {
        LoginGuest admin = requireAdmin();
        if (admin == null) {
            return new ResponseResult(403, "仅管理员可以申领酒店");
        }
        if (hotelId == null) {
            return new ResponseResult(400, "酒店ID不能为空");
        }
        Hotel hotel = hotelMapper.selectById(hotelId);
        if (hotel == null) {
            return new ResponseResult(404, "酒店不存在");
        }
        HotelClaim exist = hotelClaimMapper.selectOne(new LambdaQueryWrapper<HotelClaim>()
            .eq(HotelClaim::getHotelId, hotelId));
        if (exist != null) {
            if (Objects.equals(exist.getGuestId(), admin.getGuest().getId())) {
                return new ResponseResult(200, "该酒店已由当前管理员申领", buildHotelDashboard(hotel, exist));
            }
            return new ResponseResult(409, "该酒店已被其他管理员申领");
        }
        HotelClaim claim;
        try {
            claim = saveClaim(hotelId, admin.getGuest().getId());
        } catch (DuplicateKeyException ex) {
            return new ResponseResult(409, "该酒店已被其他管理员申领");
        }
        return new ResponseResult(200, "酒店申领成功", buildHotelDashboard(hotel, claim));
    }

    public ResponseResult searchHotelsForClaim(String name) {
        LoginGuest admin = requireAdmin();
        if (admin == null) {
            return new ResponseResult(403, "仅管理员可以搜索可申领酒店");
        }

        LambdaQueryWrapper<Hotel> queryWrapper = new LambdaQueryWrapper<Hotel>()
            .orderByAsc(Hotel::getId)
            .last("limit 20");
        if (!isBlank(name)) {
            queryWrapper.like(Hotel::getName, name.trim());
        }

        List<Hotel> hotelList = hotelMapper.selectList(queryWrapper);
        List<Map<String, Object>> previews = new ArrayList<>();
        for (Hotel hotel : hotelList) {
            HotelClaim claim = currentClaim(hotel.getId());
            Map<String, Object> preview = buildHotelDashboard(hotel, claim);
            preview.put("claimed", claim != null);
            preview.put("claimable", claim == null || Objects.equals(claim.getGuestId(), admin.getGuest().getId()));
            preview.put("claimedByCurrentAdmin", claim != null && Objects.equals(claim.getGuestId(), admin.getGuest().getId()));
            previews.add(preview);
        }
        return new ResponseResult(200, "查询成功", previews);
    }

    public ResponseResult updateHotel(Integer hotelId, String name, String province, String city) {
        LoginGuest admin = requireAdmin();
        if (admin == null || !ownsHotel(admin.getGuest().getId(), hotelId)) {
            return new ResponseResult(403, "只能管理自己旗下的酒店");
        }
        if (isBlank(name) || isBlank(province) || isBlank(city)) {
            return new ResponseResult(400, "酒店名称、省份和城市不能为空");
        }

        Location location = findOrCreateLocation(province, city);
        hotelMapper.update(null, new LambdaUpdateWrapper<Hotel>()
            .eq(Hotel::getId, hotelId)
            .set(Hotel::getName, name.trim())
            .set(Hotel::getLocationId, location.getId()));
        Hotel hotel = hotelMapper.selectById(hotelId);
        HotelClaim claim = hotelClaimMapper.selectOne(new LambdaQueryWrapper<HotelClaim>()
            .eq(HotelClaim::getHotelId, hotelId));
        return new ResponseResult(200, "酒店信息已更新", buildHotelDashboard(hotel, claim));
    }

    public ResponseResult updateRoomType(Integer hotelId, Integer typeId, String roomType, Double price, String service) {
        LoginGuest admin = requireAdmin();
        if (admin == null || !ownsHotel(admin.getGuest().getId(), hotelId)) {
            return new ResponseResult(403, "只能管理自己旗下的酒店");
        }
        Type type = typeMapper.selectOne(new LambdaQueryWrapper<Type>()
            .eq(Type::getId, typeId)
            .eq(Type::getHotelId, hotelId));
        if (type == null) {
            return new ResponseResult(404, "房型不存在");
        }
        if (price == null || price < 0) {
            return new ResponseResult(400, "价格不能小于 0");
        }
        LambdaUpdateWrapper<Type> updateWrapper = new LambdaUpdateWrapper<Type>()
            .eq(Type::getId, typeId)
            .eq(Type::getHotelId, hotelId)
            .set(Type::getPrice, price)
            .set(Type::getService, service == null ? "" : service.trim());
        if (!isBlank(roomType)) {
            updateWrapper.set(Type::getRoomType, roomType.trim());
        }
        typeMapper.update(null, updateWrapper);
        return new ResponseResult(200, "房型信息已更新", buildHotelDashboard(hotelMapper.selectById(hotelId), currentClaim(hotelId)));
    }

    @Transactional
    public ResponseResult createRoomType(Integer hotelId, String roomType, Double price, String service,
                                         Integer roomStart, Integer roomCount) {
        LoginGuest admin = requireAdmin();
        if (admin == null || !ownsHotel(admin.getGuest().getId(), hotelId)) {
            return new ResponseResult(403, "只能管理自己旗下的酒店");
        }
        if (isBlank(roomType) || price == null || price < 0) {
            return new ResponseResult(400, "房型名称不能为空，价格不能小于 0");
        }
        int start = roomStart == null || roomStart <= 0 ? 401 : roomStart;
        int count = roomCount == null || roomCount <= 0 ? 3 : Math.min(roomCount, 50);
        createTypeAndRooms(hotelId, roomType.trim(), price, service == null ? "" : service.trim(), start, count);
        return new ResponseResult(200, "房型已新增", buildHotelDashboard(hotelMapper.selectById(hotelId), currentClaim(hotelId)));
    }

    public ResponseResult addRooms(Integer hotelId, Integer typeId, Integer roomStart, Integer roomCount) {
        LoginGuest admin = requireAdmin();
        if (admin == null || !ownsHotel(admin.getGuest().getId(), hotelId)) {
            return new ResponseResult(403, "只能管理自己旗下的酒店");
        }
        Type type = typeMapper.selectOne(new LambdaQueryWrapper<Type>()
            .eq(Type::getId, typeId)
            .eq(Type::getHotelId, hotelId));
        if (type == null) {
            return new ResponseResult(404, "房型不存在");
        }
        int start = roomStart == null || roomStart <= 0 ? 501 : roomStart;
        int count = roomCount == null || roomCount <= 0 ? 1 : Math.min(roomCount, 50);
        createRooms(typeId, start, count);
        return new ResponseResult(200, "房间已新增", buildHotelDashboard(hotelMapper.selectById(hotelId), currentClaim(hotelId)));
    }

    private Map<String, Object> buildHotelDashboard(Hotel hotel, HotelClaim claim) {
        Map<String, Object> item = new LinkedHashMap<>();
        Location location = hotel.getLocationId() == null ? null : locationMapper.selectById(hotel.getLocationId());
        List<Type> types = typeMapper.selectList(new LambdaQueryWrapper<Type>().eq(Type::getHotelId, hotel.getId()));
        List<Map<String, Object>> typeItems = new ArrayList<>();

        int roomCount = 0;
        int activeOrders = 0;
        int totalOrders = 0;
        double totalRevenue = 0.0;
        Date now = new Date();

        for (Type type : types) {
            List<Room> rooms = roomMapper.selectList(new LambdaQueryWrapper<Room>().eq(Room::getRoomTypeId, type.getId()));
            int typeOrders = 0;
            int typeActiveOrders = 0;
            double typeRevenue = 0.0;
            roomCount += rooms.size();

            for (Room room : rooms) {
                List<Record> records = recordMapper.selectList(new LambdaQueryWrapper<Record>().eq(Record::getRoomId, room.getId()));
                typeOrders += records.size();
                for (Record record : records) {
                    if (record.getBookEndTime() != null && record.getBookEndTime().after(now)) {
                        typeActiveOrders++;
                    }
                    typeRevenue += type.getPrice() * bookingDays(record);
                }
            }

            totalOrders += typeOrders;
            activeOrders += typeActiveOrders;
            totalRevenue += typeRevenue;

            Map<String, Object> typeItem = new LinkedHashMap<>();
            typeItem.put("id", type.getId());
            typeItem.put("roomType", type.getRoomType());
            typeItem.put("price", type.getPrice());
            typeItem.put("service", type.getService());
            typeItem.put("roomCount", rooms.size());
            typeItem.put("totalOrders", typeOrders);
            typeItem.put("activeOrders", typeActiveOrders);
            typeItem.put("revenue", typeRevenue);
            typeItems.add(typeItem);
        }

        item.put("id", hotel.getId());
        item.put("name", hotel.getName());
        item.put("province", location == null ? "" : location.getProvince());
        item.put("city", location == null ? "" : location.getCity());
        item.put("claimedAt", claim == null ? null : claim.getCreatedAt());
        item.put("roomCount", roomCount);
        item.put("typeCount", types.size());
        item.put("activeOrders", activeOrders);
        item.put("totalOrders", totalOrders);
        item.put("totalRevenue", totalRevenue);
        item.put("types", typeItems);
        return item;
    }

    private LoginGuest requireAdmin() {
        UsernamePasswordAuthenticationToken authentication =
            (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginGuest)) {
            return null;
        }
        LoginGuest loginGuest = (LoginGuest) authentication.getPrincipal();
        return "1".equals(loginGuest.getGuest().getRoot()) ? loginGuest : null;
    }

    private boolean ownsHotel(Integer guestId, Integer hotelId) {
        if (guestId == null || hotelId == null) {
            return false;
        }
        return hotelClaimMapper.selectCount(new LambdaQueryWrapper<HotelClaim>()
            .eq(HotelClaim::getGuestId, guestId)
            .eq(HotelClaim::getHotelId, hotelId)) > 0;
    }

    private Location findOrCreateLocation(String province, String city) {
        Location location = locationMapper.selectOne(new LambdaQueryWrapper<Location>()
            .eq(Location::getProvince, province.trim())
            .eq(Location::getCity, city.trim()));
        if (location != null) {
            return location;
        }
        Location created = new Location();
        created.setProvince(province.trim());
        created.setCity(city.trim());
        locationMapper.insert(created);
        return created;
    }

    private void createDefaultRooms(Integer hotelId) {
        createTypeAndRooms(hotelId, "标准间", 299.0, "免费 WiFi、24 小时热水、双床", 101, 3);
        createTypeAndRooms(hotelId, "大床房", 399.0, "免费 WiFi、城市景观、大床", 201, 3);
        createTypeAndRooms(hotelId, "套房", 699.0, "独立客厅、早餐、行政礼遇", 301, 3);
    }

    private void createTypeAndRooms(Integer hotelId, String roomType, Double price, String service, int roomStart, int roomCount) {
        Type type = new Type();
        type.setHotelId(hotelId);
        type.setRoomType(roomType);
        type.setPrice(price);
        type.setService(service);
        typeMapper.insert(type);
        createRooms(type.getId(), roomStart, roomCount);
    }

    private void createRooms(Integer typeId, int roomStart, int roomCount) {
        for (int i = 0; i < roomCount; i++) {
            Room room = new Room();
            room.setRoomTypeId(typeId);
            room.setRoomNum(roomStart + i);
            roomMapper.insert(room);
        }
    }

    private HotelClaim saveClaim(Integer hotelId, Integer guestId) {
        HotelClaim claim = new HotelClaim();
        claim.setHotelId(hotelId);
        claim.setGuestId(guestId);
        claim.setCreatedAt(new Date());
        hotelClaimMapper.insert(claim);
        return claim;
    }

    private HotelClaim currentClaim(Integer hotelId) {
        return hotelClaimMapper.selectOne(new LambdaQueryWrapper<HotelClaim>().eq(HotelClaim::getHotelId, hotelId));
    }

    private long bookingDays(Record record) {
        if (record.getBookStartTime() == null || record.getBookEndTime() == null) {
            return 1;
        }
        long days = (record.getBookEndTime().getTime() - record.getBookStartTime().getTime()) / 86400000L;
        return Math.max(1, days);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
