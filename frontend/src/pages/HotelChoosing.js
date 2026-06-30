import { useState } from 'react';
import './HotelChoosing.css'
import Hotel from '../components/Hotel/Hotel'
import LocationBar from '../components/LocationBar/LocationBar'
import Nav1 from '../components/Nav1/Nav1'
import { searchHotelSummaries, showStars } from '../api/hotelApi';

const showcaseHotels = [
    {
        title: '海滨度假酒店',
        location: '适合假期放松',
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    },
    {
        title: '城市景观客房',
        location: '适合商务出行',
        image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    },
    {
        title: '高端酒店外观',
        location: '适合品质入住',
        image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
    },
];

const HotelChoosing = () => {
    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [starredIds, setStarredIds] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searchDates, setSearchDates] = useState({ startDate: '', endDate: '' });

    const handleSearch = async (city, province, name, startDate, endDate) => {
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
                    types: Array.isArray(item.types) ? item.types : [],
                    minPrice: item.minPrice,
                    roomTypeSummary: item.roomTypeSummary,
                    serviceSummary: item.serviceSummary,
                    typeCount: item.typeCount,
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
            setError('搜索失败，请检查网络连接');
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

        {!loading && !error && hotels.map(hotel => (
            <Hotel
                key={hotel.id}
                hotelId={hotel.id}
                hotelName={hotel.name}
                types={hotel.types}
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
                        <h2>为下一次出行挑选合适的酒店风格</h2>
                    </div>
                    <span>请选择目的地和日期，点击“查找酒店”开始搜索</span>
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
            <div className="state-empty">未找到酒店，请尝试其他目的地或酒店名称</div>
        )}
    </>
}

export default HotelChoosing;
