import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  bookRoom,
  evaluate,
  getHotelInfo,
  getHotelProfile,
  getRecords,
  getRoomsByType,
  replyEvaluation,
  showEvaluation,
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

const formatDate = (value) => {
  if (!value) return '-';
  return String(value).substring(0, 10);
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
  const navigate = useNavigate();
  const { isLoggedIn, refreshProfile } = useAuth();
  const numericHotelId = Number.parseInt(hotelId, 10);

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
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyMsg, setReplyMsg] = useState('');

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

  const refreshMyRecords = useCallback(() => {
    getRecords()
      .then(records => {
        const hotelRecords = (Array.isArray(records) ? records : [])
          .filter(record => Number(record.hotelId) === numericHotelId)
          .sort((first, second) => new Date(second.bookStartTime) - new Date(first.bookStartTime));
        setMyRecords(hotelRecords);
        setSelectedReviewRecordId(hotelRecords[0]?.recordId ? String(hotelRecords[0].recordId) : '');
      })
      .catch(() => setMyRecords([]));
  }, [numericHotelId]);

  useEffect(() => {
    if (!isLoggedIn) {
      setMyRecords([]);
      setSelectedReviewRecordId('');
      return;
    }
    refreshMyRecords();
  }, [isLoggedIn, numericHotelId, refreshMyRecords]);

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
    const days = Math.round((new Date(endDate) - new Date(startDate)) / 86400000);
    return days > 0 ? days : 0;
  }, [startDate, endDate]);

  const estimatedAmount = selectedType && nights > 0 ? selectedType.price * nights : 0;

  const reviewThreads = useMemo(() => {
    const roots = [];
    const repliesByParent = {};
    evaluations.forEach(item => {
      if (item.parentId) {
        repliesByParent[item.parentId] = repliesByParent[item.parentId] || [];
        repliesByParent[item.parentId].push(item);
      } else {
        roots.push(item);
      }
    });
    return roots.map(item => ({ ...item, replies: repliesByParent[item.id] || [] }));
  }, [evaluations]);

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
      setReviewMsg('请先选择一条预订记录');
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

  const handleReplySubmit = async (event, parentId) => {
    event.preventDefault();
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    const content = (replyDrafts[parentId] || '').trim();
    if (!content) {
      setReplyMsg('请输入回复内容');
      return;
    }
    try {
      const res = await replyEvaluation(parentId, content);
      if (res.code === 200) {
        setReplyDrafts(current => ({ ...current, [parentId]: '' }));
        setReplyMsg('回复成功');
        await refreshEvaluations();
      } else {
        setReplyMsg(res.msg || '回复失败');
      }
    } catch {
      setReplyMsg('回复失败');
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
            <p className={styles.subtitle}>选择房型和房间后提交预订，系统会完成付款并增加积分。</p>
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
            <span>{reviewThreads.length} 条评价</span>
          </div>

          <div className={styles.reviewComposer}>
            <div className={styles.stayStatusBar}>
              <div>
                <strong>我的评价状态</strong>
                <span>{isLoggedIn ? '选择预订记录后即可评价' : '登录后可查看预订状态并评价'}</span>
              </div>
              <span className={`${styles.statusBadge} ${currentStayStatus.className}`}>{currentStayStatus.text}</span>
            </div>

            {isLoggedIn && myRecords.length > 0 ? (
              <form className={styles.reviewForm} onSubmit={handleReviewSubmit}>
                <label>
                  预订记录
                  <select value={selectedReviewRecordId} onChange={event => setSelectedReviewRecordId(event.target.value)}>
                    {myRecords.map(record => {
                      const status = getStayStatus(record);
                      return (
                        <option key={record.recordId} value={record.recordId}>
                          {formatDate(record.bookStartTime)} 至 {formatDate(record.bookEndTime)} · {record.hotelName || hotelName} · {record.roomType || '房型'} · {status.text}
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
                    placeholder="写下这次入住体验"
                    rows={4}
                  />
                </label>
                <label>
                  图片评价
                  <input type="file" accept="image/*" onChange={event => setReviewImageFile(event.target.files?.[0] || null)} />
                </label>
                <label>
                  视频链接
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
              <div className={styles.emptyBox}>{isLoggedIn ? '你还没有预订过这家酒店，预订后即可评价。' : '请先登录，再发表评价。'}</div>
            )}

            {reviewMsg && <div className={styles.reviewMessage}>{reviewMsg}</div>}
            {replyMsg && <div className={styles.reviewMessage}>{replyMsg}</div>}
          </div>

          {reviewThreads.length === 0 && <div className={styles.emptyBox}>暂无评价</div>}
          {reviewThreads.map(ev => (
            <article key={ev.id} className={styles.reviewItem}>
              <div className={styles.scoreBubble}>{ev.score || '-'}</div>
              <div className={styles.reviewContent}>
                <div className={styles.reviewMeta}>
                  {ev.manager === 'true' && <span className={styles.managerBadge}>酒店管理员</span>}
                  入住时间：{ev.startTime || '-'} ~ {ev.endTime || '-'} · 酒店：{ev.hotelName || hotelName} · 房间：{ev.roomNum || '-'} · 住客：{ev.guestName || '匿名住客'}
                </div>
                <p>{ev.statement || '无文字评价'}</p>
                {ev.picture && (
                  <img className={styles.reviewImage} src={resolveImageUrl(ev.picture)} alt="评价图片" loading="lazy" />
                )}
                {(ev.replies || []).length > 0 && (
                  <div className={styles.replyList}>
                    {ev.replies.map(reply => (
                      <div key={reply.id} className={styles.replyItem}>
                        <div className={styles.replyMeta}>
                          {reply.manager === 'true' && <span className={styles.managerBadge}>酒店管理员</span>}
                          <strong>{reply.guestName || '匿名住客'}</strong>
                          <span>{reply.createdAt || ''}</span>
                        </div>
                        <p>{reply.statement}</p>
                      </div>
                    ))}
                  </div>
                )}
                <form className={styles.replyForm} onSubmit={event => handleReplySubmit(event, ev.id)}>
                  <input
                    value={replyDrafts[ev.id] || ''}
                    onChange={event => setReplyDrafts(current => ({ ...current, [ev.id]: event.target.value }))}
                    placeholder="回复这条评价"
                  />
                  <button type="submit">回复</button>
                </form>
              </div>
            </article>
          ))}
        </section>
      </main>
    </>
  );
};

export default HotelDetailPage;
