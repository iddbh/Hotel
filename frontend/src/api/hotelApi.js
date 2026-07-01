import client from './client';

// POST /guest/selectHotel?local=省份,城市&name=
// 返回: {code, msg, data: [{id, name}]}
export const searchHotels = (province, city, name) =>
  client.post('/guest/selectHotel', null, {
    params: { local: `${province},${city}`, name },
  });

export const searchHotelSummaries = (province, city, name, sortField = '', sortOrder = '') =>
  client.post('/guest/selectHotelSummaries', null, {
    params: { province, city, name, sortField, sortOrder },
  });

// POST /guest/hotelInfo  (JSON body: Hotel{id})
// 返回: [Type{id, roomType, hotelId, price, service}]
export const getHotelInfo = (hotel) =>
  client.post('/guest/hotelInfo', hotel);

// POST /guest/hotelProfile (JSON body: Hotel{id})
// 返回: {code, msg, data: {id, name, locationId}}
export const getHotelProfile = (hotel) =>
  client.post('/guest/hotelProfile', hotel);

// POST /guest/roomsByType?typeId=&startTime=&endTime=
// 返回: [roomNum integers]
export const getRoomsByType = (typeId, startTime, endTime) =>
  client.post('/guest/roomsByType', null, {
    params: { typeId, startTime, endTime },
  });

// POST /guest/selectRoom?hotel=&minMoney=&maxMoney=&startTime=&endTime=
// 返回: [roomNum integers]
export const selectRoom = (hotelId, minMoney, maxMoney, startTime, endTime) =>
  client.post('/guest/selectRoom', null, {
    params: { hotel: hotelId, minMoney, maxMoney, startTime, endTime },
  });

// POST /guest/book?room=&hotel=&startTime=&endTime=
// 返回: {code, msg, data}
export const bookRoom = (roomNum, hotelId, roomTypeId, startTime, endTime) =>
  client.post('/guest/book', null, {
    params: { room: roomNum, hotel: hotelId, roomTypeId, startTime, endTime },
  });

// GET /guest/record
// 返回: [ReturnRecord{guestId, roomId, price, roomType, hotelId,
//        bookStartTime, bookEndTime, recordId, over, roomName}]
export const getRecords = () => client.get('/guest/record');

// POST /guest/cancelorder?recordId=
// 返回: {code, msg, data}
export const cancelOrder = (recordId) =>
  client.post('/guest/cancelorder', null, { params: { recordId } });

// POST /guest/chooseRoom?room=&hotel=
// 返回: SerAndPri{service, price, over}
export const chooseRoom = (roomNum, hotelId) =>
  client.post('/guest/chooseRoom', null, {
    params: { room: roomNum, hotel: hotelId },
  });

// POST /guest/evaluate?statement=&picture=&score=&video=&recordId=
// 返回: string
export const evaluate = (statement, picture, score, video, recordId) =>
  client.post('/guest/evaluate', null, {
    params: { statement, picture, score, video, recordId },
  });

export const replyEvaluation = (parentId, statement) =>
  client.post('/guest/evaluation/reply', null, {
    params: { parentId, statement },
  });

export const uploadEvaluationImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return client.post('/guest/evaluation/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// POST /guest/showEvaluation?hotelId=
// 返回: [Map<String,String>]
export const showEvaluation = (hotelId) =>
  client.post('/guest/showEvaluation', null, { params: { hotelId } });

export const getMyEvaluations = () => client.get('/guest/myEvaluations');

// POST /guest/collect?hotelId=
// 返回: {code, msg, data}
export const collectHotel = (hotelId) =>
  client.post('/guest/collect', null, { params: { hotelId } });

// POST /guest/showStars
// 返回: [hotelId integers]
export const showStars = () => client.post('/guest/showStars');

// POST /guest/lookUpMoney
// 返回: double
export const lookUpMoney = () => client.post('/guest/lookUpMoney');

// POST /guest/lookUpIntegral
// 返回: double
export const lookUpIntegral = () => client.post('/guest/lookUpIntegral');

// POST /guest/topUp?money=
// 返回: {code, msg, data}
export const topUp = (money) =>
  client.post('/guest/topUp', null, { params: { money } });

export const getAccountTransactions = () => client.get('/guest/transactions');

// POST /guest/pointShopping?id=
// 返回: {code, msg, data}
export const pointShopping = (id) =>
  client.post('/guest/pointShopping', null, { params: { id } });

export const getPointShopItems = () => client.get('/guest/pointShop');

// POST /guest/averageMark
// 返回: Map<String, Integer>
export const averageMark = () => client.post('/guest/averageMark');

// POST /guest/dayAnalyse?hotelId=&day=
// 返回: Map<String, Double>
export const dayAnalyse = (hotelId, day) =>
  client.post('/guest/dayAnalyse', null, { params: { hotelId, day } });

// POST /guest/moneyAnalyse?hotelId=&startTime=&endTime=
// 返回: [Analyse{day, hotelId, money}]
export const moneyAnalyse = (hotelId, startTime, endTime) =>
  client.post('/guest/moneyAnalyse', null, {
    params: { hotelId, startTime, endTime },
  });

// POST /guest/selectRecordInfo
// 返回: [Selected{recordId, guestId, roomNum, startTime, endTime, price, over}]
export const selectRecordInfo = (hotelId, guestId, startTime, endTime, roomNum) =>
  client.post('/guest/selectRecordInfo', null, {
    params: { hotelId, guestId, startTime, endTime, roomNum },
  });

export const createAdminHotel = (name, province, city) =>
  client.post('/manager/hotel/create', null, {
    params: { name, province, city },
  });

export const claimAdminHotel = (hotelId) =>
  client.post('/manager/hotel/claim', null, {
    params: { hotelId },
  });

export const searchAdminClaimHotels = (name) =>
  client.get('/manager/hotel/search', { params: { name } });

export const getAdminHotels = () => client.get('/manager/hotels');

export const updateAdminHotel = (hotelId, name, province, city) =>
  client.post('/manager/hotel/update', null, {
    params: { hotelId, name, province, city },
  });

export const updateAdminRoomType = (hotelId, typeId, roomType, price, service) =>
  client.post('/manager/type/update', null, {
    params: { hotelId, typeId, roomType, price, service },
  });

export const createAdminRoomType = (hotelId, roomType, price, service, roomStart, roomCount) =>
  client.post('/manager/type/create', null, {
    params: { hotelId, roomType, price, service, roomStart, roomCount },
  });

export const addAdminRooms = (hotelId, typeId, roomStart, roomCount) =>
  client.post('/manager/room/create', null, {
    params: { hotelId, typeId, roomStart, roomCount },
  });
