package com.sym.hotel.controller;

import com.sym.hotel.service.HotelService;
import com.sym.hotel.service.impl.GuestService;
import com.sym.hotel.service.impl.ManagerServiceImp;
import com.sym.hotel.service.impl.MessageService;
import com.sym.hotel.bootstrap.DataInitializer;
import com.sym.hotel.vo.Analyse;
import com.sym.hotel.vo.ReturnRecord;
import com.sym.hotel.vo.Selected;
import com.sym.hotel.vo.SerAndPri;
import com.sym.hotel.common.LoginGuest;
import com.sym.hotel.common.ResponseResult;
import com.sym.hotel.entity.Message;
import com.sym.hotel.entity.Record;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.DateFormat;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/guest")
@CrossOrigin(origins = "*")
public class GuestController {
    @Autowired
    private GuestService guestService;
    @Autowired
    private ManagerServiceImp managerService;

    @RequestMapping("/record")
    public List<ReturnRecord> viewRecord() {
        return guestService.viewRecord();
    }
    @RequestMapping("/chooseRoom")
    public SerAndPri chooseRoom(@RequestParam("room") Integer roomNum, @RequestParam("hotel") Integer hotelId){
        return guestService.serAndPri(roomNum, hotelId);
    }
    @RequestMapping("/modify")
    public ResponseResult modifyRoom(@RequestParam("roomNum") Integer roomNum, @RequestParam("hotel") Integer hotelId, @RequestParam("price") Double price, @RequestParam("service") String service){
        return guestService.modifyRoom(roomNum, hotelId, price, service);
    }
    @Autowired
    private DataInitializer dataInitializer;

    @Autowired
    private HotelService hotelService;

    @GetMapping("/add")
    public ResponseResult add() {
        dataInitializer.add();
        return new ResponseResult(200, "ok", "insert");
    }
    @PostMapping("/book")
    public ResponseResult Book(@RequestParam("room") Integer roomNum,
                               @RequestParam("hotel") Integer hotelId,
                               @RequestParam(value = "roomTypeId", required = false) Integer roomTypeId,
                               @RequestParam("startTime") String start,
                               @RequestParam("endTime") String end) throws ParseException {
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd");
        Date startTime = fmt.parse(start);
        Date endTime = fmt.parse(end);
        return hotelService.book(roomNum, hotelId, roomTypeId, startTime, endTime);
    }

    @PostMapping("/cancelorder")
    public ResponseResult CancelOrder(@RequestParam("recordId") Integer recordId) {
        return hotelService.cancelOrder(recordId);
    }
    @Autowired
    MessageService messageService;
    @GetMapping("/message/select")
    public List<Message> messageSelect(){
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest  = (LoginGuest) authentication.getPrincipal();
        Integer sendId = loginGuest.getGuest().getId();
        return messageService.getMessage(sendId);
    }
    @PostMapping("/message/gusetSend")
    public void messageInsert1( @RequestParam("message") String message, @RequestParam("time") String time) throws ParseException {
        UsernamePasswordAuthenticationToken authentication = (UsernamePasswordAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();
        LoginGuest loginGuest  = (LoginGuest) authentication.getPrincipal();
        Integer sendId = loginGuest.getGuest().getId();
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
        Date Time = fmt.parse(time);
        messageService.addMessage(sendId,message,Time);
    }
    @PostMapping("/message/manageSend")
    public void messageInsert2( @RequestParam("message") String message, @RequestParam("time") String time) throws ParseException {
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
        Date Time = fmt.parse(time);
        messageService.addMessage(message,Time);
    }
    @PostMapping("/pointShopping")
    public ResponseResult pointShopping(@RequestParam("id")int id){
        return hotelService.pointShopping(id);
    }
    @GetMapping("/pointShop")
    public ResponseResult pointShopItems(){
        return hotelService.pointShopItems();
    }
    @PostMapping("topUp")
    public ResponseResult topUp(@RequestParam("money")double money){
        return hotelService.topUp(money);
    }
    @GetMapping("transactions")
    public ResponseResult accountTransactions(){
        return hotelService.accountTransactions();
    }
    @PostMapping("collect")
    public ResponseResult collect(@RequestParam("hotelId")int hotelId){
        return  hotelService.collect(hotelId);
    }
    @PostMapping("showStars")
    public List<Integer> showStars(){
        return hotelService.showStars();
    }
    @PostMapping("lookUpMoney")
    public double lookUpMoney(){
        return hotelService.lookUpMoney();
    }
    @PostMapping("evaluate")
    public String evaluate(@RequestParam("statement")String statement, @RequestParam("picture")String picture, @RequestParam("score") String score, @RequestParam("video") String video, @RequestParam("recordId")int recordId){
        return hotelService.evaluate(statement,picture,score,video,recordId);
    }
    @PostMapping("evaluation/reply")
    public ResponseResult replyEvaluation(@RequestParam("parentId") Integer parentId, @RequestParam("statement") String statement){
        return hotelService.replyEvaluation(parentId, statement);
    }
    @PostMapping("/evaluation/upload")
    public ResponseResult uploadEvaluationImage(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            return new ResponseResult(400, "图片不能为空");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            return new ResponseResult(400, "只支持图片文件");
        }
        if (file.getSize() > 3 * 1024 * 1024) {
            return new ResponseResult(400, "图片不能超过 3MB");
        }
        String originalFilename = file.getOriginalFilename();
        String extension = ".jpg";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        }
        if (!List.of(".jpg", ".jpeg", ".png", ".webp", ".gif").contains(extension)) {
            return new ResponseResult(400, "图片格式仅支持 jpg/png/webp/gif");
        }
        Path uploadDir = Paths.get(System.getProperty("java.io.tmpdir"), "hotel-uploads", "evaluations")
            .toAbsolutePath()
            .normalize();
        Files.createDirectories(uploadDir);
        String filename = UUID.randomUUID() + extension;
        Path targetPath = uploadDir.resolve(filename);
        file.transferTo(targetPath.toFile());
        return new ResponseResult(200, "上传成功", Map.of("url", "/uploads/evaluations/" + filename));
    }
    @PostMapping("showEvaluation")
    public List<Map<String, String>> showEvaluation(int hotelId){
        return hotelService.showEvaluation(hotelId);
    }
    @GetMapping("myEvaluations")
    public ResponseResult myEvaluations(){
        return hotelService.myEvaluations();
    }

    // 下面是manager controller里的东西，因为暂时无法处理跨域，先放到这里来
    @PostMapping("/selectRecordInfo")
    public List<Selected> selectRecordInfo(@RequestParam("hotelId") Integer hotelId,
                                           @RequestParam(value = "guestId", defaultValue = "-1") Integer guestId,
                                           @RequestParam(value = "startTime", defaultValue = "2000-01-01") String start,
                                           @RequestParam(value = "endTime", defaultValue = "2100-12-31") String end,
                                           @RequestParam(value = "roomNum", defaultValue = "-1") Integer roomNum) throws ParseException {
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd");
        Date startTime = fmt.parse(start);
        Date endTime = fmt.parse(end);
        return guestService.recordByRoom(roomNum, hotelId, guestId, startTime, endTime);
    }

    @PostMapping("/moneyAnalyse")
    public List<Analyse> moneyGet(@RequestParam("hotelId") Integer hotelId, @RequestParam("startTime") String start, @RequestParam("endTime") String end) throws ParseException {
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd");
        Date startTime = fmt.parse(start);
        Date endTime = fmt.parse(end);
        return guestService.moneyGet(hotelId, startTime, endTime);
    }
    @PostMapping("lookUpIntegral")
    public double lookUpIntegral(){
        return hotelService.lookUpIntegral();
    }

    @PostMapping("/dayAnalyse")
    public Map<String, Double> moneyDay(@RequestParam("hotelId") Integer hotelId, @RequestParam("day") String day) throws ParseException {
        DateFormat fmt = new SimpleDateFormat("yyyy-MM-dd");
        Date date = fmt.parse(day);
        return guestService.moneyDay(hotelId, date);
    }

    @RequestMapping("/averageMark")
    public Map<String, Integer> averageMark(){
        return guestService.averageMark();
    }
}
