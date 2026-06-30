import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAccountTransactions, topUp } from '../api/hotelApi';
import Nav1 from '../components/Nav1/Nav1';
import styles from './UserProfilePage.module.css';

const mbtiOptions = ['', 'INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
const cityOptions = ['', '深圳市', '广州市', '北京市', '上海市', '杭州市'];
const roomTypeOptions = ['', '标准间', '大床房', '套房'];

const UserProfilePage = () => {
  const { profile, profileLoading, refreshProfile, updateProfile, logout } = useAuth();
  const [form, setForm] = useState({
    email: '',
    mbti: '',
    cityPreference: '',
    roomTypePreference: '',
  });
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [recharging, setRecharging] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const navigate = useNavigate();

  const loadTransactions = useCallback(async () => {
    try {
      const res = await getAccountTransactions();
      setTransactions(res.code === 200 && Array.isArray(res.data) ? res.data : []);
    } catch {
      setTransactions([]);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    loadTransactions();
  }, [refreshProfile, loadTransactions]);

  useEffect(() => {
    if (profile) {
      setForm({
        email: profile.email || '',
        mbti: profile.mbti || '',
        cityPreference: profile.cityPreference || '',
        roomTypePreference: profile.roomTypePreference || '',
      });
    }
  }, [profile]);

  const changeField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await updateProfile(form);
      setMessage(res.code === 200 ? '资料已保存' : (res.msg || '保存失败'));
    } catch (error) {
      setMessage(error?.msg || '网络错误，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleRecharge = async (event) => {
    event.preventDefault();
    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('请输入大于 0 的充值金额');
      return;
    }
    setRecharging(true);
    setMessage('');
    try {
      const res = await topUp(amount);
      setMessage(res.code === 200 ? '充值成功，余额已更新' : (res.msg || '充值失败'));
      if (res.code === 200) {
        setRechargeAmount('');
        await refreshProfile();
        await loadTransactions();
      }
    } catch (error) {
      setMessage(error?.msg || '网络错误，请稍后重试');
    } finally {
      setRecharging(false);
    }
  };

  const formatTime = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('zh-CN', { hour12: false });
  };

  return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
      <section className={styles.panel}>
        <div className={styles.header}>
          <div>
            <p className={styles.kicker}>个人中心</p>
            <h1>{profile?.name || '住客资料'}</h1>
          </div>
          <button type="button" className={styles.logoutButton} onClick={handleLogout}>
            退出登录
          </button>
        </div>

        <div className={styles.summaryGrid}>
          <div className={styles.summaryItem}>
            <span>用户编号</span>
            <strong>{profile?.id || '-'}</strong>
          </div>
          <div className={styles.summaryItem}>
            <span>账户余额</span>
            <strong>¥{Number(profile?.balance || 0).toFixed(2)}</strong>
          </div>
          <div className={styles.summaryItem}>
            <span>当前积分</span>
            <strong>{Number(profile?.integral || 0).toFixed(0)}</strong>
          </div>
          <div className={styles.summaryItem}>
            <span>账号角色</span>
            <strong>{profile?.root === '1' ? '管理员' : '住客'}</strong>
          </div>
        </div>

        <section className={styles.walletPanel}>
          <div className={styles.walletHeader}>
            <div>
              <h2>账户充值</h2>
              <p>虚拟充值：输入多少金额，就增加多少余额。</p>
            </div>
            <strong>当前余额：¥{Number(profile?.balance || 0).toFixed(2)}</strong>
          </div>
          <form className={styles.rechargeForm} onSubmit={handleRecharge}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={rechargeAmount}
              onChange={(event) => setRechargeAmount(event.target.value)}
              placeholder="请输入充值金额"
            />
            <button type="submit" disabled={recharging || profileLoading}>
              {recharging ? '充值中...' : '立即充值'}
            </button>
          </form>
        </section>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            邮箱
            <input
              type="email"
              value={form.email}
              onChange={(event) => changeField('email', event.target.value)}
              placeholder="请输入邮箱"
            />
          </label>
          <label>
            MBTI
            <select value={form.mbti} onChange={(event) => changeField('mbti', event.target.value)}>
              {mbtiOptions.map((option) => <option key={option} value={option}>{option || '暂不填写'}</option>)}
            </select>
          </label>
          <label>
            城市偏好
            <select value={form.cityPreference} onChange={(event) => changeField('cityPreference', event.target.value)}>
              {cityOptions.map((option) => <option key={option} value={option}>{option || '暂不填写'}</option>)}
            </select>
          </label>
          <label>
            房型偏好
            <select value={form.roomTypePreference} onChange={(event) => changeField('roomTypePreference', event.target.value)}>
              {roomTypeOptions.map((option) => <option key={option} value={option}>{option || '暂不填写'}</option>)}
            </select>
          </label>

          {message && <div className={styles.message}>{message}</div>}

          <div className={styles.actions}>
            <button type="submit" disabled={saving || profileLoading}>
              {saving ? '保存中...' : '保存资料'}
            </button>
            <Link to="/orders">查看历史记录</Link>
          </div>
        </form>

        <section className={styles.transactionPanel}>
          <div className={styles.transactionHeader}>
            <h2>充值 / 消费记录</h2>
            <button type="button" onClick={loadTransactions}>刷新流水</button>
          </div>
          {transactions.length === 0 ? (
            <p className={styles.emptyTransactions}>暂无流水记录</p>
          ) : (
            <div className={styles.transactionList}>
              {transactions.map((item) => (
                <div className={styles.transactionItem} key={item.id}>
                  <div>
                    <strong>{item.transactionType === 'RECHARGE' ? '充值' : '消费'}</strong>
                    <span>{item.description || '-'}</span>
                    <small>{formatTime(item.createdAt)}</small>
                  </div>
                  <div className={item.amount >= 0 ? styles.amountIn : styles.amountOut}>
                    {item.amount >= 0 ? '+' : '-'}¥{Math.abs(Number(item.amount || 0)).toFixed(2)}
                    <small>余额 ¥{Number(item.balanceAfter || 0).toFixed(2)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>
      </main>
    </>
  );
};

export default UserProfilePage;
