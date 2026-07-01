import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import styles from './LocationBar.module.css';

const locationOptions = {
    '广东省': ['深圳市', '广州市'],
    '北京市': ['北京市'],
    '上海市': ['上海市'],
    '浙江省': ['杭州市'],
};

const roomOptions = ['大床房', '双人房', '标准套房', '总统套房'];

const cityProvinceMap = Object.entries(locationOptions).reduce((result, [province, cities]) => {
    cities.forEach(cityName => {
        result[cityName] = province;
    });
    return result;
}, {});

const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const today = () => formatDate(new Date());

const tomorrow = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return formatDate(date);
};

const LocationBar = ({ onSearch }) => {
    const { profile } = useAuth();
    const [activePanel, setActivePanel] = useState(null);
    const [province, setProvince] = useState('广东省');
    const [city, setCity] = useState('深圳市');
    const [startDate, setStartDate] = useState(today());
    const [endDate, setEndDate] = useState(tomorrow());
    const [roomType, setRoomType] = useState('大床房');
    const [guestCount, setGuestCount] = useState(2);
    const [hotelName, setHotelName] = useState('');

    const cityOptions = useMemo(() => locationOptions[province] || [], [province]);

    useEffect(() => {
        const preferredCity = profile?.cityPreference;
        if (preferredCity && cityProvinceMap[preferredCity]) {
            setProvince(cityProvinceMap[preferredCity]);
            setCity(preferredCity);
        }
    }, [profile?.cityPreference]);

    useEffect(() => {
        if (!cityOptions.includes(city)) {
            setCity(cityOptions[0] || '');
        }
    }, [city, cityOptions]);

    useEffect(() => {
        if (profile?.cityPreference) return;
        fetch('https://ipapi.co/json/')
            .then(response => response.ok ? response.json() : null)
            .then(data => {
                const ipCity = data?.city ? `${String(data.city).replace(/市$/, '')}市` : '';
                if (ipCity && cityProvinceMap[ipCity]) {
                    setProvince(cityProvinceMap[ipCity]);
                    setCity(ipCity);
                }
            })
            .catch(() => {});
    }, [profile?.cityPreference]);

    const togglePanel = (panel) => {
        setActivePanel(current => current === panel ? null : panel);
    };

    const handleSearch = () => {
        setActivePanel(null);
        onSearch?.({
            city,
            province,
            name: hotelName.trim(),
            startDate,
            endDate,
            roomPreference: roomType,
            guestCount,
        });
    };

    return (
        <div className={styles.locationBar}>
            <div className={styles.locationInfo}>
                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'dest' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('dest')}
                >
                    <span>目的地 / 酒店</span>
                    <strong>{province} · {city}</strong>
                </button>

                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'date' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('date')}
                >
                    <span>日期</span>
                    <strong>{startDate} 至 {endDate}</strong>
                </button>

                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'room' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('room')}
                >
                    <span>房型 / 人数</span>
                    <strong>{roomType} · {guestCount} 人</strong>
                </button>

                <button type="button" className={styles.searchBtn} onClick={handleSearch}>
                    查找酒店
                </button>
            </div>

            {activePanel && (
                <div className={styles.inlineEditor}>
                    {activePanel === 'dest' && (
                        <>
                            <label>
                                省份
                                <select value={province} onChange={event => setProvince(event.target.value)}>
                                    {Object.keys(locationOptions).map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>
                            <label>
                                城市
                                <select value={city} onChange={event => setCity(event.target.value)}>
                                    {cityOptions.map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>
                            <label>
                                酒店
                                <input
                                    value={hotelName}
                                    onChange={event => setHotelName(event.target.value)}
                                    type="text"
                                />
                            </label>
                        </>
                    )}

                    {activePanel === 'date' && (
                        <>
                            <label>
                                入住
                                <input value={startDate} onChange={event => setStartDate(event.target.value)} type="date" />
                            </label>
                            <label>
                                退房
                                <input value={endDate} onChange={event => setEndDate(event.target.value)} type="date" />
                            </label>
                        </>
                    )}

                    {activePanel === 'room' && (
                        <>
                            <label>
                                房型
                                <select value={roomType} onChange={event => setRoomType(event.target.value)}>
                                    {roomOptions.map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>
                            <label>
                                人数
                                <input
                                    value={guestCount}
                                    onChange={event => setGuestCount(event.target.value)}
                                    type="number"
                                    min="1"
                                />
                            </label>
                        </>
                    )}

                    <button type="button" className={styles.doneBtn} onClick={() => setActivePanel(null)}>
                        完成
                    </button>
                </div>
            )}
        </div>
    );
};

export default LocationBar;
