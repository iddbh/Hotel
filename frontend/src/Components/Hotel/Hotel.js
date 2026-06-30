import { useNavigate } from 'react-router-dom';
import styles from './Hotel.module.css'

const defaultHotelImages = [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
];

const Hotel = ({ hotelId, hotelName, types = [], isStarred = false, startDate = '', endDate = '' }) => {
    const navigate = useNavigate();
    const goDetail = () => navigate(`/hotel/${hotelId}`, { state: { hotelName, startDate, endDate } });
    const image = defaultHotelImages[Math.abs(Number(hotelId) || 0) % defaultHotelImages.length];

    // 浠庢埧鍨嬫暟鎹腑鎻愬彇鏄剧ず淇℃伅
    const typeNames = [...new Set(types.map(t => t.roomType))].join(' / ') || '璞崕閰掑簵';
    const minPrice = types.length > 0
        ? Math.min(...types.map(t => t.price))
        : null;
    const serviceSummary = types.length > 0
        ? types[0].service || ''
        : '';

    return <div className={styles.hotelBlocks}>
        <div className={styles.hotelInfo}>
            <div className={styles.hotelImg}>
                <span onClick={goDetail} style={{ cursor: 'pointer' }}>
                    <img src={image} alt={hotelName || 'hotel image'} loading="lazy" decoding="async" />
                </span>
            </div>
            <div className={styles.hotelDetail}>
                <div className={styles.hotelName}>
                    <span onClick={goDetail} style={{ cursor: 'pointer' }}>
                        <div className={styles.hotelNameCN}>
                            {isStarred && '猸?'}{hotelName || `閰掑簵 #${hotelId}`}
                        </div>
                        <div className={styles.hotelNameEN}>
                            {typeNames} {minPrice != null && `| ¥${minPrice}起`}
                        </div>
                    </span>
                </div>
                <div className={styles.hotelAddr}>
                    {serviceSummary}
                </div>
                <div className={styles.hotelIntro}>
                    房型数量: {types.length} 种 | 最低价格: {minPrice != null ? `¥${minPrice}/晚` : '暂无'}
                </div>
            </div>
            <div className={styles.hotelLogo}>
                <img src={image} alt={hotelName || 'hotel image'} loading="lazy" decoding="async" />
            </div>
        </div>
        <div className={styles.hotelBooking}>
            <button className={styles.hotelBookingBtn} onClick={goDetail}>
                绔嬪嵆棰勮
            </button>
        </div>
    </div>
}

export default Hotel;
