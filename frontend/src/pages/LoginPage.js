import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Nav1 from '../components/Nav1/Nav1';
import styles from '../components/Login/Login.module.css';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(username, password);
      if (res.code === 200) {
        navigate(res.data?.root === '1' ? '/admin' : '/', { replace: true });
      } else {
        setError(res.msg || '登录失败');
      }
    } catch (error) {
      setError(error?.msg || '网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Nav1 showBack />
      <div className={styles.Loginbox}>
        <div className={styles.loginTitle}><h1>登录</h1></div>
        <div className={styles.loginForm}>
          <form className={styles.loginTab} onSubmit={handleSubmit}>
            <table>
              <tbody>
                <tr>
                  <div className={styles.formRow1}>
                    <span className={styles.noticeInfo1}>用户名：</span>
                    <input
                      className={styles.inputText1}
                      type='text'
                      placeholder="请输入用户名"
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                    />
                  </div>
                </tr>
                <tr>
                  <div className={styles.formRow1}>
                    <span className={styles.noticeInfo2}>密码：</span>
                    <input
                      className={styles.inputText2}
                      type='password'
                      placeholder="请输入密码"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>
                </tr>
              </tbody>
            </table>
            {error && <div style={{ color: '#d32f2f', textAlign: 'center', fontSize: '1.5vh', marginTop: '1vh' }}>{error}</div>}
            <div className={styles.btnBox}>
              <input type='submit' value={loading ? '登录中...' : '登录'} className={styles.btn1} disabled={loading} />
              <input type='reset' value='重置' className={styles.btn1} onClick={() => { setUsername(''); setPassword(''); setError(''); }} />
            </div>
          </form>
        </div>
        <span className={styles.forgetNotice}>忘记密码？</span>
      </div>

      <div className={styles.Regbox}>
        <div className={styles.slogan}>
          <ul>
            <span className={styles.sloganLi}>- 免费 Wi-Fi！</span>
            <span className={styles.sloganLi}>- 更多好礼！</span><br />
            <span className={styles.sloganLi}>- 不定期折扣！</span>
            <span className={styles.sloganLi}>- 更多福利，立即加入！</span>
          </ul>
        </div>
        <Link className={styles.head1} to="/register">立即注册</Link>
      </div>
    </div>
  );
};

export default LoginPage;
