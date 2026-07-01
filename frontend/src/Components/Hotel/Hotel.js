import { useNavigate } from 'react-router-dom';
import styles from './Hotel.module.css';

const defaultHotelImages = [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
];

const Hotel = ({
    hotelId,
    hotelName,
    province = '',
    city = '',
    types = [],
    minPrice: providedMinPrice = null,
    roomTypeSummary = '',
    popularRoomSummary = '',
    averageScore = 0,
    bookingCount = 0,
    isStarred = false,
    startDate = '',
    endDate = '',
}) => {
    const navigate = useNavigate();
    const goDetail = () => navigate(`/hotel/${hotelId}`, { state: { hotelName, startDate, endDate } });
    const image = defaultHotelImages[Math.abs(Number(hotelId) || 0) % defaultHotelImages.length];

    const typeNames = roomTypeSummary || [...new Set(types.map(type => type.roomType))].join(' / ') || '暂无房型';
    const minPrice = providedMinPrice ?? (types.length > 0 ? Math.min(...types.map(type => type.price)) : null);
    const hotRooms = popularRoomSummary
        || types.slice(0, 3).map(type => `${type.roomType} ¥${type.price}/晚`).join('；')
        || '暂无房型';
    const serviceSummary = types.length > 0 ? types[0].service || '' : '';
    const scoreText = Number(averageScore || 0) > 0 ? `${Number(averageScore).toFixed(1)}分` : '暂无';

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
                            {isStarred && '★ '}{hotelName || `酒店 #${hotelId}`}
                        </div>
                        <div className={styles.hotelNameEN}>
                            {province}{city} · {typeNames} {minPrice != null && `| ¥${minPrice}/晚起`}
                        </div>
                    </span>
                </div>
                <div className={styles.hotelAddr}>
                    <span>评分 {scoreText}</span>
                    <span>预订 {bookingCount || 0}</span>
                </div>
                <div className={styles.hotelIntro}>
                    <span><strong>热门房型：</strong>{hotRooms}</span>
                    {serviceSummary && <small>{serviceSummary}</small>}
                </div>
            </div>
            <div className={styles.hotelLogo}>
                <img src={image} alt={hotelName || 'hotel image'} loading="lazy" decoding="async" />
            </div>
        </div>
        <div className={styles.hotelBooking}>
            <button className={styles.hotelBookingBtn} onClick={goDetail}>
                查看房型
            </button>
        </div>
    </div>;
};

export default Hotel;
