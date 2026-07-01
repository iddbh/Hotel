import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { uploadAvatar } from '../api/authApi';
import { getAccountTransactions, topUp } from '../api/hotelApi';
import Nav1 from '../components/Nav1/Nav1';
import styles from './UserProfilePage.module.css';

const mbtiOptions = ['', 'INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
const cityOptions = ['', '深圳市', '广州市', '北京市', '上海市', '杭州市'];
const genderOptions = ['', '女', '男', '不展示'];
const roomTypeOptions = ['', '标准间', '大床房', '双人房', '套房'];
const styleOptions = ['', '设计感', '城市景观', '海景度假', '安静治愈', '亲子友好', '商务高效'];
const budgetOptions = ['', '300 以下', '300-600', '600-1000', '1000 以上'];
const companionOptions = ['', '独自旅行', '情侣出行', '朋友出行', '家庭亲子', '商务出差'];
const tagOptions = ['拍照出片', '周末放松', '美食探索', '夜景', '健身泳池', '交通便利', '安静睡眠', '高性价比'];

const emptyForm = {
  email: '',
  nickname: '',
  avatarUrl: '',
  bio: '',
  gender: '',
  birthday: '',
  mbti: '',
  cityPreference: '',
  roomTypePreference: '',
  travelTags: '',
  hotelStylePreference: '',
  budgetPreference: '',
  companionPreference: '',
};

const UserProfilePage = () => {
  const { profile, profileLoading, refreshProfile, updateProfile, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const isSetup = searchParams.get('setup') === '1';
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [recharging, setRecharging] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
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
        nickname: profile.nickname || '',
        avatarUrl: profile.avatarUrl || '',
        bio: profile.bio || '',
        gender: profile.gender || '',
        birthday: profile.birthday || '',
        mbti: profile.mbti || '',
        cityPreference: profile.cityPreference || '',
        roomTypePreference: profile.roomTypePreference || '',
        travelTags: profile.travelTags || '',
        hotelStylePreference: profile.hotelStylePreference || '',
        budgetPreference: profile.budgetPreference || '',
        companionPreference: profile.companionPreference || '',
      });
    }
  }, [profile]);

  const changeField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const selectedTags = form.travelTags ? form.travelTags.split(',').filter(Boolean) : [];

  const toggleTag = (tag) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter(item => item !== tag)
      : [...selectedTags, tag];
    changeField('travelTags', nextTags.join(','));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await updateProfile(form);
      setMessage(res.code === 200 ? '资料已保存' : (res.msg || '保存失败'));
      if (res.code === 200 && isSetup) {
        navigate('/profile', { replace: true });
      }
    } catch (error) {
      setMessage(error?.msg || '网络错误');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    setMessage('');
    try {
      const res = await uploadAvatar(file);
      if (res.code === 200 && res.data?.url) {
        changeField('avatarUrl', res.data.url);
        setMessage('头像已上传，保存资料后生效');
      } else {
        setMessage(res.msg || '头像上传失败');
      }
    } catch (error) {
      setMessage(error?.msg || '头像上传失败');
    } finally {
      setAvatarUploading(false);
      event.target.value = '';
    }
  };

  const handleRecharge = async (event) => {
    event.preventDefault();
    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('请输入有效金额');
      return;
    }
    setRecharging(true);
    setMessage('');
    try {
      const res = await topUp(amount);
      setMessage(res.code === 200 ? '充值成功' : (res.msg || '充值失败'));
      if (res.code === 200) {
        setRechargeAmount('');
        await refreshProfile();
        await loadTransactions();
      }
    } catch (error) {
      setMessage(error?.msg || '网络错误');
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
              <p className={styles.kicker}>{isSetup ? '完善资料' : '个人中心'}</p>
              <h1>{form.nickname || profile?.name || '住客资料'}</h1>
            </div>
            <button type="button" className={styles.logoutButton} onClick={handleLogout}>
              退出登录
            </button>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label>
              昵称
              <input type="text" value={form.nickname} onChange={(event) => changeField('nickname', event.target.value)} />
            </label>
            <label>
              头像
              <div className={styles.avatarUpload}>
                <div className={styles.avatarPreview}>
                  {form.avatarUrl ? <img src={form.avatarUrl} alt="头像预览" /> : <span>{(form.nickname || profile?.name || '住').slice(0, 1)}</span>}
                </div>
                <div>
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={avatarUploading} />
                  <small>{avatarUploading ? '上传中...' : '选择本地图片作为头像'}</small>
                </div>
              </div>
            </label>
            <label className={styles.fullRow}>
              简介
              <textarea value={form.bio} onChange={(event) => changeField('bio', event.target.value)} />
            </label>
            <label>
              邮箱
              <input type="email" value={form.email} onChange={(event) => changeField('email', event.target.value)} />
            </label>
            <label>
              性别
              <select value={form.gender} onChange={(event) => changeField('gender', event.target.value)}>
                {genderOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              生日
              <input type="date" value={form.birthday} onChange={(event) => changeField('birthday', event.target.value)} />
            </label>
            <label>
              MBTI
              <select value={form.mbti} onChange={(event) => changeField('mbti', event.target.value)}>
                {mbtiOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              常用城市
              <select value={form.cityPreference} onChange={(event) => changeField('cityPreference', event.target.value)}>
                {cityOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              房型偏好
              <select value={form.roomTypePreference} onChange={(event) => changeField('roomTypePreference', event.target.value)}>
                {roomTypeOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              酒店风格
              <select value={form.hotelStylePreference} onChange={(event) => changeField('hotelStylePreference', event.target.value)}>
                {styleOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              预算
              <select value={form.budgetPreference} onChange={(event) => changeField('budgetPreference', event.target.value)}>
                {budgetOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <label>
              同行
              <select value={form.companionPreference} onChange={(event) => changeField('companionPreference', event.target.value)}>
                {companionOptions.map((option) => <option key={option} value={option}>{option || '不填写'}</option>)}
              </select>
            </label>
            <div className={styles.fullRow}>
              <span className={styles.fieldTitle}>旅行标签</span>
              <div className={styles.tagGrid}>
                {tagOptions.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    className={selectedTags.includes(tag) ? styles.activeTag : ''}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {message && <div className={styles.message}>{message}</div>}

            <div className={styles.actions}>
              <button type="submit" disabled={saving || profileLoading}>
                {saving ? '保存中...' : '保存资料'}
              </button>
              {isSetup && <Link to="/">稍后设置</Link>}
              {!isSetup && <Link to="/orders">历史记录</Link>}
            </div>
          </form>

          {!isSetup && (
            <>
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
                  <span>积分</span>
                  <strong>{Number(profile?.integral || 0).toFixed(0)}</strong>
                </div>
                <div className={styles.summaryItem}>
                  <span>角色</span>
                  <strong>{profile?.root === '1' ? '管理员' : '住客'}</strong>
                </div>
              </div>

              <section className={styles.walletPanel}>
                <div className={styles.walletHeader}>
                  <div>
                    <h2>账户充值</h2>
                  </div>
                  <strong>余额 ¥{Number(profile?.balance || 0).toFixed(2)}</strong>
                </div>
                <form className={styles.rechargeForm} onSubmit={handleRecharge}>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={rechargeAmount}
                    onChange={(event) => setRechargeAmount(event.target.value)}
                  />
                  <button type="submit" disabled={recharging || profileLoading}>
                    {recharging ? '充值中...' : '充值'}
                  </button>
                </form>
              </section>

              <section className={styles.transactionPanel}>
                <div className={styles.transactionHeader}>
                  <h2>充值 / 消费记录</h2>
                  <button type="button" onClick={loadTransactions}>刷新</button>
                </div>
                {transactions.length === 0 ? (
                  <p className={styles.emptyTransactions}>暂无记录</p>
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
            </>
          )}
        </section>
      </main>
    </>
  );
};

export default UserProfilePage;
