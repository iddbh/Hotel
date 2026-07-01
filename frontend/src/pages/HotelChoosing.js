import { useMemo, useState } from 'react';
import './HotelChoosing.css';
import Hotel from '../components/Hotel/Hotel';
import LocationBar from '../components/LocationBar/LocationBar';
import Nav1 from '../components/Nav1/Nav1';
import { searchHotelSummaries, showStars } from '../api/hotelApi';

const showcaseHotels = [
    {
        title: '海滨度假酒店',
        location: '假期放松',
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    },
    {
        title: '城市景观客房',
        location: '商务出行',
        image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    },
    {
        title: '高端酒店外观',
        location: '品质入住',
        image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
    },
];

const sortGroups = [
    { key: 'price', label: '价格', field: 'minPrice', defaultDirection: 'asc' },
    { key: 'score', label: '评分', field: 'averageScore', defaultDirection: 'desc' },
    { key: 'booking', label: '预订', field: 'bookingCount', defaultDirection: 'desc' },
];

const numberValue = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const HotelChoosing = () => {
    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [starredIds, setStarredIds] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searchDates, setSearchDates] = useState({ startDate: '', endDate: '' });
    const [sortState, setSortState] = useState({ key: 'price', direction: 'asc' });

    const sortedHotels = useMemo(() => {
        const option = sortGroups.find(item => item.key === sortState.key) || sortGroups[0];
        const direction = sortState.direction || option.defaultDirection;
        const fallback = direction === 'asc' ? Number.MAX_VALUE : Number.MIN_VALUE;
        return [...hotels].sort((first, second) => {
            const firstValue = numberValue(first[option.field], fallback);
            const secondValue = numberValue(second[option.field], fallback);
            const diff = firstValue - secondValue;
            if (diff === 0) return String(first.name || '').localeCompare(String(second.name || ''), 'zh-CN');
            return direction === 'asc' ? diff : -diff;
        });
    }, [hotels, sortState]);

    const toggleSort = (group) => {
        setSortState(current => {
            if (current.key === group.key) {
                return { key: group.key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
            }
            return { key: group.key, direction: group.defaultDirection };
        });
    };

    const handleSearch = async ({ city, province, name, startDate, endDate }) => {
        setLoading(true);
        setError(null);
        setSearched(true);
        setSearchDates({ startDate: startDate || '', endDate: endDate || '' });
        try {
            const res = await searchHotelSummaries(province, city, name);
            if (res.code === 200 && res.data && res.data.length > 0) {
                setHotels(res.data.map(item => ({
                    id: item.id,
                    name: item.name,
                    province: item.province,
                    city: item.city,
                    types: Array.isArray(item.types) ? item.types : [],
                    minPrice: item.minPrice,
                    roomTypeSummary: item.roomTypeSummary,
                    popularRoomSummary: item.popularRoomSummary,
                    serviceSummary: item.serviceSummary,
                    typeCount: item.typeCount,
                    averageScore: item.averageScore,
                    bookingCount: item.bookingCount,
                })));

                const token = localStorage.getItem('token');
                if (token) {
                    showStars().then(setStarredIds).catch(() => {});
                }
            } else {
                setHotels([]);
                if (res.msg && res.msg !== 'OK' && res.msg !== 'ok') {
                    setError(res.msg);
                }
            }
        } catch {
            setError('搜索失败');
            setHotels([]);
        } finally {
            setLoading(false);
        }
    };

    return <>
        <Nav1 />
        <LocationBar onSearch={handleSearch} />

        {loading && (
            <div className="state-loading">搜索中...</div>
        )}

        {error && (
            <div className="state-error">{error}</div>
        )}

        {!loading && !error && searched && hotels.length > 0 && (
            <div className="hotel-sort-bar">
                {sortGroups.map(option => (
                    <button
                        key={option.key}
                        type="button"
                        className={sortState.key === option.key ? 'active' : ''}
                        onClick={() => toggleSort(option)}
                    >
                        {option.label}{sortState.key === option.key ? (sortState.direction === 'asc' ? '↑' : '↓') : ''}
                    </button>
                ))}
            </div>
        )}

        {!loading && !error && sortedHotels.map(hotel => (
            <Hotel
                key={hotel.id}
                hotelId={hotel.id}
                hotelName={hotel.name}
                province={hotel.province}
                city={hotel.city}
                types={hotel.types}
                minPrice={hotel.minPrice}
                roomTypeSummary={hotel.roomTypeSummary}
                popularRoomSummary={hotel.popularRoomSummary}
                averageScore={hotel.averageScore}
                bookingCount={hotel.bookingCount}
                isStarred={starredIds.includes(hotel.id)}
                startDate={searchDates.startDate}
                endDate={searchDates.endDate}
            />
        ))}

        {!loading && !error && !searched && (
            <section className="home-showcase">
                <div className="showcase-header">
                    <div>
                        <p>热门入住灵感</p>
                        <h2>为下一次出行挑选酒店风格</h2>
                    </div>
                </div>
                <div className="showcase-grid">
                    {showcaseHotels.map(item => (
                        <article className="showcase-card" key={item.title}>
                            <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
                            <div className="showcase-card-body">
                                <h3>{item.title}</h3>
                                <p>{item.location}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>
        )}

        {!loading && !error && searched && hotels.length === 0 && (
            <div className="state-empty">未找到酒店</div>
        )}
    </>;
};

export default HotelChoosing;
