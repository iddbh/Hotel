import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cancelOrder, getMyEvaluations, getRecords } from '../api/hotelApi';
import Nav1 from '../components/Nav1/Nav1';
import styles from './OrdersPage.module.css';

const fmtDate = (date) => {
  if (!date) return '-';
  return typeof date === 'string' ? date.substring(0, 10) : date;
};

const OrdersPage = () => {
  const [records, setRecords] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [expandedRecordId, setExpandedRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadHistory = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      getRecords().catch(() => []),
      getMyEvaluations().catch(() => ({ code: 500, data: [] })),
    ])
      .then(([recordData, evaluationRes]) => {
        setRecords(Array.isArray(recordData) ? recordData : []);
        setEvaluations(evaluationRes?.code === 200 && Array.isArray(evaluationRes.data) ? evaluationRes.data : []);
      })
      .catch(() => setError('加载历史记录失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadHistory(); }, []);

  const handleCancel = async (recordId) => {
    if (!window.confirm('确认取消这条预订？')) return;
    try {
      const res = await cancelOrder(recordId);
      if (res.code === 200) {
        setRecords(prev => prev.filter(record => record.recordId !== recordId));
      } else {
        alert(res.msg || '取消失败');
      }
    } catch {
      alert('网络错误');
    }
  };

  const goHotel = (item) => {
    if (!item?.hotelId) return;
    navigate(`/hotel/${item.hotelId}`, {
      state: {
        hotelName: item.hotelName,
        startDate: fmtDate(item.bookStartTime || item.startTime),
        endDate: fmtDate(item.bookEndTime || item.endTime),
      },
    });
  };

  if (loading) return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
        <div className={styles.state}>加载中...</div>
      </main>
    </>
  );

  if (error) return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
        <div className={styles.error}>{error}</div>
      </main>
    </>
  );

  return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
        <section className={styles.headerCard}>
          <p>HISTORY</p>
          <h1>历史记录</h1>
        </section>

        <section className={styles.sectionBlock}>
          <h2>订房记录</h2>
          {records.length === 0 && <div className={styles.state}>暂无订房记录</div>}
          <div className={styles.list}>
            {records.map(record => {
              const expanded = expandedRecordId === record.recordId;
              return (
                <article key={record.recordId} className={styles.orderCard}>
                  <div className={styles.orderLine}>
                    <div>
                      <button type="button" className={styles.hotelLink} onClick={() => goHotel(record)}>
                        {record.hotelName || '未知酒店'}
                      </button>
                      <span>{fmtDate(record.bookStartTime)} 至 {fmtDate(record.bookEndTime)}</span>
                    </div>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.detailButton}
                        onClick={() => setExpandedRecordId(expanded ? null : record.recordId)}
                      >
                        详情
                      </button>
                      {record.over && (
                        <button type="button" className={styles.cancelButton} onClick={() => handleCancel(record.recordId)}>
                          取消
                        </button>
                      )}
                    </div>
                  </div>
                  {expanded && (
                    <div className={styles.detailGrid}>
                      <div><span>房型</span><strong>{record.roomType || '-'}</strong></div>
                      <div><span>房间</span><strong>{record.roomName ? `${record.roomName} 房` : '-'}</strong></div>
                      <div><span>价格</span><strong>¥{Number(record.price || 0).toFixed(2)}</strong></div>
                      <div><span>状态</span><strong>{record.over ? '有效' : '已过期'}</strong></div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className={styles.sectionBlock}>
          <h2>历史评价</h2>
          {evaluations.length === 0 && <div className={styles.state}>暂无评价记录</div>}
          <div className={styles.list}>
            {evaluations.map(item => (
              <article key={item.id || `${item.record}-${item.createdAt}`} className={styles.reviewCard}>
                <div className={styles.reviewTop}>
                  <button type="button" className={styles.hotelLink} onClick={() => goHotel(item)}>
                    {item.hotelName || '未知酒店'}
                  </button>
                  <span>{item.createdAt || `${item.startTime || '-'} 至 ${item.endTime || '-'}`}</span>
                </div>
                <p>{item.statement || '无文字评价'}</p>
                <div className={styles.reviewMeta}>评分 {item.score || '-'} · 房间 {item.roomNum || '-'}</div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
};

export default OrdersPage;
