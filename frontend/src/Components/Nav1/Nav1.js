import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './Nav1.module.css'

const parentRouteMap = {
    '/login': '/',
    '/register': '/login',
    '/orders': '/',
    '/points': '/',
    '/profile': '/',
    '/admin': '/',
};

const getParentPath = (pathname, fallback) => {
    if (parentRouteMap[pathname]) return parentRouteMap[pathname];
    if (pathname.startsWith('/hotel/')) return '/';

    const parts = pathname.split('/').filter(Boolean);
    if (parts.length <= 1) return fallback;
    return `/${parts.slice(0, -1).join('/')}`;
};

const Nav1 = ({ showBack = false, backFallback = '/' }) => {
    const { isLoggedIn, profile } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleBack = () => {
        navigate(getParentPath(location.pathname, backFallback));
    };

    return <div className={styles.navBox}>
        <div className={styles.navInner}>
            <div className={styles.navLeft}>
                {showBack && (
                    <button type="button" className={styles.backButton} onClick={handleBack}>
                        ← 返回上一级
                    </button>
                )}
                <Link to="/" className={styles.brand}>酒店预订系统</Link>
            </div>
            <div className={styles.navBox2}>
                <ul>
                    <li>
                        <button type="button" className={`${styles.navContent} ${styles.navButton}`}>
                            帮助
                        </button>
                    </li>
                    <li>
                        <button type="button" className={`${styles.navContent} ${styles.navButton}`}>
                            常见问题
                        </button>
                    </li>
                    <li>
                        <Link to="/orders" className={styles.navContent}>
                            历史记录
                        </Link>
                    </li>
                    <li>
                        <Link to="/points" className={styles.navContent}>
                            积分商城
                        </Link>
                    </li>
                    {profile?.root === '1' && (
                        <li>
                            <Link to="/admin" className={styles.navContent}>
                                管理员工作台
                            </Link>
                        </li>
                    )}
                    <li>
                        {isLoggedIn ? (
                            <Link to="/profile" className={styles.navContent}>
                                {profile?.name || '个人中心'}
                            </Link>
                        ) : (
                            <Link to="/login" className={styles.navContent}>
                                登录或注册
                            </Link>
                        )}
                    </li>
                </ul>
            </div>
        </div>
    </div>
}

export default Nav1;
