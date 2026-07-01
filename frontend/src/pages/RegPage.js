import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Nav1 from '../components/Nav1/Nav1';
import styles from '../components/Reg/Reg.module.css';
import eye from '../assets/眼睛_隐藏_o.svg';

const RegPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPwd) { setError('两次密码不一致'); return; }
    setLoading(true);
    setError('');
    try {
      const guestData = { name, password, email, root: '0', balance: 0, integral: 0 };
      const res = await register(guestData);
      if (res.code === 200) {
        navigate('/profile?setup=1', { replace: true });
      } else {
        setError(res.msg || '注册失败');
      }
    } catch (error) {
      setError(error?.msg || '网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Nav1 showBack backFallback="/login" />
      <div className={styles.regBox}>
      <div>
        <form className={styles.RegTab} onSubmit={handleSubmit}>
          <table>
            <tbody>
              <tr className={styles.tableRow1}>
                <td>
                  <div>
                    <div className={styles.noticeInfo}>用户名</div>
                    <input className={styles.inputText1} type='text' value={name}
                      onChange={e => setName(e.target.value)} placeholder="2-32 个字符" />
                  </div>
                </td>
                <td>
                  <div>
                    <div className={styles.noticeInfo}>邮箱</div>
                    <input className={styles.inputText1} type='email' value={email}
                      onChange={e => setEmail(e.target.value)} placeholder="请输入邮箱地址" />
                  </div>
                </td>
              </tr>
              <tr className={styles.tableRow1}>
                <td>
                  <div>
                    <div className={styles.noticeInfo}>密码</div>
                    <input className={styles.inputText1} type='password' value={password}
                      onChange={e => setPassword(e.target.value)} placeholder="至少 6 位密码" />
                    <span className={styles.seePwd}><img src={eye} alt="" /></span>
                  </div>
                </td>
                <td>
                  <div>
                    <div className={styles.noticeInfo}>确认密码</div>
                    <input className={styles.inputText1} type='password' value={confirmPwd}
                      onChange={e => setConfirmPwd(e.target.value)} placeholder="再次输入密码" />
                    <span className={styles.seePwd}><img src={eye} alt="" /></span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </form>

        {error && <div style={{ color: '#d32f2f', textAlign: 'center', fontSize: '1.5vh', marginTop: '1vh' }}>{error}</div>}

        <div className={styles.btnsBox}>
          <button className={styles.resetBtn} type="button"
            onClick={() => { setName(''); setEmail(''); setPassword(''); setConfirmPwd(''); setError(''); }}>
            重置
          </button>
        </div>
        <div className={styles.btnsBox}>
          <button className={styles.joinBtn} type="button" onClick={handleSubmit} disabled={loading}>
            {loading ? '注册中...' : '注册'}
          </button>
        </div>
        <div className={styles.btnsBox}>
          <Link to="/login">
            <button className={styles.cancelBtn} type="button">返回登录</button>
          </Link>
        </div>
      </div>
      </div>
    </>
  );
};

export default RegPage;
