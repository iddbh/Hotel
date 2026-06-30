import { useState } from 'react';
import styles from './LocationBar.module.css';

const cityOptions = [
    '广东省 深圳市',
    '广东省 广州市',
    '北京市 北京市',
    '上海市 上海市',
    '浙江省 杭州市',
];

const roomOptions = ['大床房', '双人房', '标准套房', '总统套房'];

const LocationBar = ({ onSearch }) => {
    const [activePanel, setActivePanel] = useState(null);
    const [inputDest, setInputDest] = useState('广东省 深圳市');
    const [inputDate1, setInputDate1] = useState('');
    const [inputDate2, setInputDate2] = useState('');
    const [inputRoom, setInputRoom] = useState('大床房');
    const [inputGuestNum, setInputGuestNum] = useState(2);
    const [hotelName, setHotelName] = useState('');

    const togglePanel = (panel) => {
        setActivePanel(current => current === panel ? null : panel);
    };

    const handleSearch = () => {
        const parts = inputDest.includes(',') ? inputDest.split(',') : inputDest.split(/\s+/);
        const province = (parts[0] || '').trim();
        const city = (parts[1] || '').trim();
        setActivePanel(null);
        if (onSearch) {
            onSearch(city, province, hotelName.trim(), inputDate1, inputDate2);
        }
    };

    const dateText = inputDate1 || inputDate2
        ? `${inputDate1 || '未定'} 至 ${inputDate2 || '未定'}`
        : '选择入住与退房日期';

    return (
        <div className={styles.locationBar}>
            <div className={styles.locationInfo}>
                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'dest' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('dest')}
                >
                    <span>目的地 / 酒店</span>
                    <strong>{inputDest}</strong>
                    <small>{hotelName ? `酒店名：${hotelName}` : '可按酒店名筛选'}</small>
                </button>

                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'date' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('date')}
                >
                    <span>入住日期</span>
                    <strong>{dateText}</strong>
                    <small>点击修改日期</small>
                </button>

                <button
                    type="button"
                    className={`${styles.infoBlock} ${activePanel === 'room' ? styles.activeBlock : ''}`}
                    onClick={() => togglePanel('room')}
                >
                    <span>客房及住客</span>
                    <strong>{inputRoom} / {inputGuestNum} 人</strong>
                    <small>点击修改房型与人数</small>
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
                                目的地
                                <select value={inputDest} onChange={event => setInputDest(event.target.value)}>
                                    {cityOptions.map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>
                            <label>
                                酒店名称
                                <input
                                    value={hotelName}
                                    onChange={event => setHotelName(event.target.value)}
                                    type="text"
                                    placeholder="输入酒店名称（可选）"
                                />
                            </label>
                        </>
                    )}

                    {activePanel === 'date' && (
                        <>
                            <label>
                                入住日期
                                <input value={inputDate1} onChange={event => setInputDate1(event.target.value)} type="date" />
                            </label>
                            <label>
                                退房日期
                                <input value={inputDate2} onChange={event => setInputDate2(event.target.value)} type="date" />
                            </label>
                        </>
                    )}

                    {activePanel === 'room' && (
                        <>
                            <label>
                                房型偏好
                                <select value={inputRoom} onChange={event => setInputRoom(event.target.value)}>
                                    {roomOptions.map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>
                            <label>
                                住客人数
                                <input
                                    value={inputGuestNum}
                                    onChange={event => setInputGuestNum(event.target.value)}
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
