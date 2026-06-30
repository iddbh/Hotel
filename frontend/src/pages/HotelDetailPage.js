import { useState, useEffect, useMemo } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import {
  getHotelInfo,
  getHotelProfile,
  getRoomsByType,
  bookRoom,
  showEvaluation,
  getRecords,
  evaluate,
  uploadEvaluationImage,
} from '../api/hotelApi';
import { useAuth } from '../context/AuthContext';
import Nav1 from '../components/Nav1/Nav1';
import styles from './HotelDetailPage.module.css';

const resolveImageUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return url;
};

const getStayStatus = (record) => {
  const now = new Date();
  const start = new Date(record.bookStartTime);
  const end = new Date(record.bookEndTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { text: '未预订', className: styles.statusNone };
  }
  if (now < start) return { text: '入住前', className: styles.statusBefore };
  if (now <= end) return { text: '入住时', className: styles.statusDuring };
  return { text: '入住后', className: styles.statusAfter };
};

const HotelDetailPage = () => {
  const { hotelId } = useParams();
  const routeLocation = useLocation();
  const { isLoggedIn, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const numericHotelId = parseInt(hotelId, 10);
  const [hotelName, setHotelName] = useState(routeLocation.state?.hotelName || '');
  const [types, setTypes] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [myRecords, setMyRecords] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedTypeId, setSelectedTypeId] = useState(null);
  const [selectedRoomNum, setSelectedRoomNum] = useState(null);
  const [selectedReviewRecordId, setSelectedReviewRecordId] = useState('');
  const [loading, setLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [startDate, setStartDate] = useState(routeLocation.state?.startDate || '');
  const [endDate, setEndDate] = useState(routeLocation.state?.endDate || '');
  const [bookingMsg, setBookingMsg] = useState('');
  const [bookingResult, setBookingResult] = useState(null);
  const [reviewForm, setReviewForm] = useState({ score: '5', statement: '', video: '' });
  const [reviewImageFile, setReviewImageFile] = useState(null);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getHotelProfile({ id: numericHotelId }).catch(() => null),
      getHotelInfo({ id: numericHotelId }).catch(() => []),
      showEvaluation(numericHotelId).catch(() => []),
    ])
      .then(([profileRes, typesData, evalsData]) => {
        if (profileRes?.code === 200 && profileRes.data?.name) {
          setHotelName(profileRes.data.name);
        }
        const roomTypes = Array.isArray(typesData) ? typesData : [];
        setTypes(roomTypes);
        setSelectedTypeId(roomTypes[0]?.id || null);
        setEvaluations(Array.isArray(evalsData) ? evalsData : []);
      })
      .catch(() => setError('加载酒店信息失败'))
      .finally(() => setLoading(false));
  }, [numericHotelId]);

  useEffect(() => {
    if (!isLoggedIn) {
      setMyRecords([]);
      setSelectedReviewRecordId('');
      return;
    }

    getRecords()
      .then(records => {
        const hotelRecords = (Array.isArray(records) ? records : [])
          .filter(record => Number(record.hotelId) === numericHotelId)
          .sort((first, second) => new Date(second.bookStartTime) - new Date(first.bookStartTime));
        setMyRecords(hotelRecords);
        setSelectedReviewRecordId(hotelRecords[0]?.recordId ? String(hotelRecords[0].recordId) : '');
      })
      .catch(() => setMyRecords([]));
  }, [isLoggedIn, numericHotelId]);

  const selectedType = useMemo(
    () => types.find(type => type.id === selectedTypeId) || null,
    [types, selectedTypeId]
  );

  const selectedReviewRecord = useMemo(
    () => myRecords.find(record => String(record.recordId) === String(selectedReviewRecordId)) || null,
    [myRecords, selectedReviewRecordId]
  );

  const currentStayStatus = selectedReviewRecord
    ? getStayStatus(selectedReviewRecord)
    : { text: '未预订', className: styles.statusNone };

  const nights = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.round((end - start) / 86400000);
    return days > 0 ? days : 0;
  }, [startDate, endDate]);

  const estimatedAmount = selectedType && nights > 0 ? selectedType.price * nights : 0;

  useEffect(() => {
    setSelectedRoomNum(null);
    setAvailableRooms([]);
    if (!selectedTypeId || !startDate || !endDate || nights <= 0) return;

    setRoomsLoading(true);
    getRoomsByType(selectedTypeId, startDate, endDate)
      .then(roomNums => setAvailableRooms(Array.isArray(roomNums) ? roomNums : []))
      .catch(() => {
        setAvailableRooms([]);
        setBookingMsg('可用房间加载失败，请稍后再试');
      })
      .finally(() => setRoomsLoading(false));
  }, [selectedTypeId, startDate, endDate, nights]);

  const refreshEvaluations = async () => {
    const latestEvaluations = await showEvaluation(numericHotelId).catch(() => []);
    setEvaluations(Array.isArray(latestEvaluations) ? latestEvaluations : []);
  };

  const refreshMyRecords = () => {
    getRecords()
      .then(records => {
        const hotelRecords = (Array.isArray(records) ? records : [])
          .filter(record => Number(record.hotelId) === numericHotelId)
          .sort((first, second) => new Date(second.bookStartTime) - new Date(first.bookStartTime));
        setMyRecords(hotelRecords);
        setSelectedReviewRecordId(hotelRecords[0]?.recordId ? String(hotelRecords[0].recordId) : '');
      })
      .catch(() => {});
  };

  const handleSelectType = (typeId) => {
    setSelectedTypeId(typeId);
    setBookingMsg('');
    setBookingResult(null);
  };

  const handleBook = async () => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    if (!selectedType) {
      setBookingMsg('请选择房型');
      return;
    }
    if (!startDate || !endDate || nights <= 0) {
      setBookingMsg('请选择有效的入住和退房日期');
      return;
    }
    if (!selectedRoomNum) {
      setBookingMsg('请选择具体房间后再预订');
      return;
    }

    setBookingMsg('正在提交订单并付款...');
    setBookingResult(null);
    try {
      const res = await bookRoom(selectedRoomNum, numericHotelId, selectedType.id, startDate, endDate);
      if (res.code === 200 && res.data && typeof res.data === 'object') {
        setBookingResult(res.data);
        setBookingMsg(res.msg || '预订成功，已完成付款并增加积分');
        refreshProfile();
        refreshMyRecords();
      } else {
        setBookingMsg(res.data || res.msg || '预订失败');
      }
    } catch (err) {
      setBookingMsg(err?.msg || '网络错误，预订失败');
    }
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    if (!selectedReviewRecordId) {
      setReviewMsg('请先选择一个预订记录');
      return;
    }
    if (!reviewForm.statement.trim()) {
      setReviewMsg('请填写评价内容');
      return;
    }

    setReviewSubmitting(true);
    setReviewMsg('正在提交评价...');
    try {
      let pictureUrl = '';
      if (reviewImageFile) {
        const uploadRes = await uploadEvaluationImage(reviewImageFile);
        if (uploadRes.code !== 200) {
          setReviewMsg(uploadRes.msg || '图片上传失败');
          setReviewSubmitting(false);
          return;
        }
        pictureUrl = uploadRes.data?.url || '';
      }
      const result = await evaluate(
        reviewForm.statement.trim(),
        pictureUrl,
        reviewForm.score,
        reviewForm.video.trim(),
        Number(selectedReviewRecordId)
      );
      setReviewMsg(typeof result === 'string' ? result : (result?.msg || '评价成功'));
      setReviewForm({ score: '5', statement: '', video: '' });
      setReviewImageFile(null);
      await refreshEvaluations();
    } catch (err) {
      setReviewMsg(err?.msg || '评价失败，请稍后重试');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) return <>
    <Nav1 showBack />
    <div className="state-loading">加载中...</div>
  </>;
  if (error) return <>
    <Nav1 showBack />
    <div className="state-error">{error}</div>
  </>;

  return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
        <section className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>酒店详情</p>
            <h1>{hotelName || '酒店详情'}</h1>
            <p className={styles.subtitle}>先选择房型和房间，再提交预订。订单会立即扣款，并按付款金额增加积分。</p>
          </div>
          <div className={styles.heroSide}>
            <div className={styles.heroBadge}>
              <span>当前酒店</span>
              <strong>{hotelName || '酒店详情'}</strong>
            </div>
            <div className={styles.navActions}>
              <button type="button" onClick={() => navigate('/')}>重新选择酒店</button>
            </div>
          </div>
        </section>

        <section className={styles.bookingPanel}>
          <div className={styles.sectionTitle}>
            <h2>预订信息</h2>
            <span>{selectedType ? `已选房型：${selectedType.roomType}` : '请选择房型'}</span>
          </div>

          <div className={styles.dateGrid}>
            <label>
              入住日期
              <input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} />
            </label>
            <label>
              退房日期
              <input type="date" value={endDate} onChange={event => setEndDate(event.target.value)} />
            </label>
            <div className={styles.estimateBox}>
              <span>预计付款</span>
              <strong>{estimatedAmount > 0 ? `¥${estimatedAmount.toFixed(2)}` : '待选择'}</strong>
              <small>{nights > 0 ? `${nights} 晚，积分 +${estimatedAmount.toFixed(0)}` : '退房日期需晚于入住日期'}</small>
            </div>
          </div>

          <h3 className={styles.subhead}>选择房型</h3>
          {types.length === 0 && <div className={styles.emptyBox}>暂无房型信息</div>}
          <div className={styles.typeGrid}>
            {types.map(type => (
              <button
                type="button"
                key={type.id}
                className={`${styles.typeCard} ${type.id === selectedTypeId ? styles.selectedType : ''}`}
                onClick={() => handleSelectType(type.id)}
              >
                <span className={styles.typeName}>{type.roomType || '标准房型'}</span>
                <strong>¥{type.price}/晚</strong>
                <small>{type.service || 'WiFi、24小时热水'}</small>
              </button>
            ))}
          </div>

          <h3 className={styles.subhead}>选择房间</h3>
          <div className={styles.roomArea}>
            {!startDate || !endDate ? (
              <div className={styles.emptyBox}>先选择入住和退房日期后，再查看可用房间。</div>
            ) : roomsLoading ? (
              <div className={styles.emptyBox}>正在加载可用房间...</div>
            ) : availableRooms.length === 0 ? (
              <div className={styles.emptyBox}>当前房型在该日期暂无可用房间。</div>
            ) : (
              availableRooms.map(roomNum => (
                <button
                  type="button"
                  key={roomNum}
                  className={`${styles.roomButton} ${roomNum === selectedRoomNum ? styles.selectedRoom : ''}`}
                  onClick={() => setSelectedRoomNum(roomNum)}
                >
                  {roomNum}
                </button>
              ))
            )}
          </div>

          <div className={styles.checkoutBar}>
            <div>
              <span>订单确认</span>
              <strong>
                {hotelName || '当前酒店'} · {selectedType?.roomType || '未选房型'} · {selectedRoomNum ? `${selectedRoomNum} 房` : '未选房间'}
              </strong>
            </div>
            <button type="button" onClick={handleBook}>付款并预订</button>
          </div>

          {bookingMsg && (
            <div className={`${styles.message} ${bookingResult ? styles.successMessage : styles.warnMessage}`}>
              {bookingMsg}
            </div>
          )}
          {bookingResult && (
            <div className={styles.paymentResult}>
              <div><span>支付金额</span><strong>¥{Number(bookingResult.payAmount || 0).toFixed(2)}</strong></div>
              <div><span>获得积分</span><strong>+{Number(bookingResult.earnedIntegral || 0).toFixed(0)}</strong></div>
              <div><span>账户余额</span><strong>¥{Number(bookingResult.balance || 0).toFixed(2)}</strong></div>
              <div><span>当前积分</span><strong>{Number(bookingResult.integral || 0).toFixed(0)}</strong></div>
            </div>
          )}
        </section>

        <section className={styles.reviewPanel}>
          <div className={styles.sectionTitle}>
            <h2>住客评价</h2>
            <span>{evaluations.length} 条评价</span>
          </div>

          <div className={styles.reviewComposer}>
            <div className={styles.stayStatusBar}>
              <div>
                <strong>我的评价状态</strong>
                <span>{isLoggedIn ? '选择你的预订记录后即可评价' : '登录后可查看预订状态并评价'}</span>
              </div>
              <span className={`${styles.statusBadge} ${currentStayStatus.className}`}>{currentStayStatus.text}</span>
            </div>

            {isLoggedIn && myRecords.length > 0 ? (
              <form className={styles.reviewForm} onSubmit={handleReviewSubmit}>
                <label>
                  选择预订记录
                  <select value={selectedReviewRecordId} onChange={event => setSelectedReviewRecordId(event.target.value)}>
                    {myRecords.map(record => {
                      const status = getStayStatus(record);
                      return (
                        <option key={record.recordId} value={record.recordId}>
                          {record.bookStartTime || '-'} 至 {record.bookEndTime || '-'} · {record.hotelName || hotelName} · {record.roomType || '房型'} · {status.text}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <label>
                  评分
                  <select value={reviewForm.score} onChange={event => setReviewForm({ ...reviewForm, score: event.target.value })}>
                    <option value="5">5 分 · 非常满意</option>
                    <option value="4">4 分 · 满意</option>
                    <option value="3">3 分 · 一般</option>
                    <option value="2">2 分 · 待改进</option>
                    <option value="1">1 分 · 不满意</option>
                  </select>
                </label>
                <label className={styles.fullField}>
                  评价内容
                  <textarea
                    value={reviewForm.statement}
                    onChange={event => setReviewForm({ ...reviewForm, statement: event.target.value })}
                    placeholder="说说这次入住体验、房型、服务或位置感受"
                    rows={4}
                  />
                </label>
                <label>
                  图片评价
                  <input
                    type="file"
                    accept="image/*"
                    onChange={event => setReviewImageFile(event.target.files?.[0] || null)}
                  />
                </label>
                <label>
                  视频链接（可选）
                  <input
                    type="url"
                    value={reviewForm.video}
                    onChange={event => setReviewForm({ ...reviewForm, video: event.target.value })}
                    placeholder="https://..."
                  />
                </label>
                {reviewImageFile && <div className={styles.reviewPreview}>已选择图片：{reviewImageFile.name}</div>}
                <button type="submit" disabled={reviewSubmitting}>{reviewSubmitting ? '提交中...' : '提交评价'}</button>
              </form>
            ) : (
              <div className={styles.emptyBox}>{isLoggedIn ? '你还没有预订过这家酒店，预订后即可评价。' : '请先登录，再查看你的预订状态并发表评价。'}</div>
            )}

            {reviewMsg && <div className={styles.reviewMessage}>{reviewMsg}</div>}
          </div>

          {evaluations.length === 0 && <div className={styles.emptyBox}>暂无评价</div>}
          {evaluations.map((ev, index) => (
            <article key={index} className={styles.reviewItem}>
              <div className={styles.scoreBubble}>{ev.score || '-'}</div>
              <div>
                <div className={styles.reviewMeta}>
                  入住时间：{ev.startTime || '-'} ~ {ev.endTime || '-'} · 酒店：{ev.hotelName || hotelName} · 房间：{ev.roomNum || '-'} · 住客：{ev.guestName || '匿名住客'}
                </div>
                <p>{ev.statement || '无文字评价'}</p>
                {ev.picture && (
                  <img className={styles.reviewImage} src={resolveImageUrl(ev.picture)} alt="评价图片" />
                )}
              </div>
            </article>
          ))}
        </section>
      </main>
    </>
  );
};

export default HotelDetailPage;
