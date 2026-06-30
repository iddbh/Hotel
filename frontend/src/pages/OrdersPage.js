import { useState, useEffect } from 'react';
import { getRecords, cancelOrder } from '../api/hotelApi';
import Nav1 from '../components/Nav1/Nav1';
import styles from './OrdersPage.module.css';

const OrdersPage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadRecords = () => {
    setLoading(true);
    getRecords()
      .then(data => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setError('加载订单失败，请稍后重试'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadRecords(); }, []);

  const handleCancel = async (recordId) => {
    if (!window.confirm('确认取消这条预订吗？')) return;
    try {
      const res = await cancelOrder(recordId);
      if (res.code === 200) {
        setRecords(prev => prev.filter(r => r.recordId !== recordId));
        alert('取消成功');
      } else {
        alert(res.msg || '取消失败');
      }
    } catch {
      alert('网络错误，取消失败');
    }
  };

  const fmtDate = (date) => {
    if (!date) return '-';
    return typeof date === 'string' ? date.substring(0, 10) : date;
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
          <p>ORDER HISTORY</p>
          <h1>我的历史记录</h1>
          <span>查看酒店名称、入住时间、房型、房间与价格信息。</span>
        </section>

        {records.length === 0 && (
          <div className={styles.state}>暂无订单记录</div>
        )}

        <section className={styles.list}>
          {records.map(record => (
            <article key={record.recordId} className={styles.orderCard}>
              <div className={styles.orderInfo}>
                <div className={styles.orderTitle}>
                  <h2>{record.hotelName || '未知酒店'} · {record.roomType || '未知房型'}</h2>
                  <span className={record.over ? styles.activeBadge : styles.expiredBadge}>
                    {record.over ? '有效' : '已过期'}
                  </span>
                </div>
                <div className={styles.detailGrid}>
                  <div><span>房间</span><strong>{record.roomName ? `${record.roomName} 房` : '-'}</strong></div>
                  <div><span>入住时间</span><strong>{fmtDate(record.bookStartTime)}</strong></div>
                  <div><span>退房时间</span><strong>{fmtDate(record.bookEndTime)}</strong></div>
                  <div><span>房型</span><strong>{record.roomType || '-'}</strong></div>
                  <div><span>价格</span><strong>¥{Number(record.price || 0).toFixed(2)}</strong></div>
                </div>
              </div>

              {record.over && (
                <button type="button" className={styles.cancelButton} onClick={() => handleCancel(record.recordId)}>
                  取消预订
                </button>
              )}
            </article>
          ))}
        </section>
      </main>
    </>
  );
};

export default OrdersPage;
