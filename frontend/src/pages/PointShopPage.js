import { useEffect, useState } from 'react';
import { getPointShopItems, pointShopping } from '../api/hotelApi';
import { useAuth } from '../context/AuthContext';
import Nav1 from '../components/Nav1/Nav1';
import styles from './PointShopPage.module.css';

const fallbackImage = 'https://images.unsplash.com/photo-1563911302283-d2bc129e7570?auto=format&fit=crop&w=800&q=80';

const PointShopPage = () => {
  const { profile, refreshProfile, isLoggedIn } = useAuth();
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState(null);

  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await getPointShopItems();
      setItems(res.code === 200 && Array.isArray(res.data) ? res.data : []);
    } catch {
      setMessage('积分商品加载失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    if (isLoggedIn) refreshProfile();
  }, [isLoggedIn, refreshProfile]);

  const handleBuy = async (item) => {
    if (!isLoggedIn) {
      setMessage('请先登录后再兑换积分商品');
      return;
    }
    setBuyingId(item.id);
    setMessage('');
    try {
      const res = await pointShopping(item.id);
      setMessage(res.data || res.msg || (res.code === 200 ? '兑换成功' : '兑换失败'));
      await refreshProfile();
    } catch (error) {
      setMessage(error?.msg || '网络错误，请稍后重试');
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
      <section className={styles.hero}>
        <div>
          <p>POINTS MALL</p>
          <h1>积分商城</h1>
          <span>用预订获得的积分兑换房费券、升级权益和酒店周边。</span>
        </div>
        <div className={styles.pointsCard}>
          <span>当前积分</span>
          <strong>{Number(profile?.integral || 0).toFixed(0)}</strong>
        </div>
      </section>

      {message && <div className={styles.message}>{message}</div>}
      {loading && <div className={styles.state}>商品加载中...</div>}

      {!loading && (
        <section className={styles.grid}>
          {items.map((item) => {
            const enough = Number(profile?.integral || 0) >= Number(item.integral || 0);
            return (
              <article className={styles.card} key={item.id}>
                <img src={item.picture || fallbackImage} alt={item.product} />
                <div className={styles.cardBody}>
                  <h2>{item.product}</h2>
                  <p>兑换后可在酒店预订或前台服务中使用。</p>
                  <div className={styles.cardFoot}>
                    <strong>{Number(item.integral || 0).toFixed(0)} 积分</strong>
                    <button type="button" disabled={buyingId === item.id || !enough} onClick={() => handleBuy(item)}>
                      {buyingId === item.id ? '兑换中...' : enough ? '立即兑换' : '积分不足'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          {items.length === 0 && <div className={styles.state}>暂无积分商品</div>}
        </section>
      )}
      </main>
    </>
  );
};

export default PointShopPage;
