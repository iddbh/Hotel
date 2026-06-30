import { useEffect, useMemo, useState } from 'react';
import {
  addAdminRooms,
  claimAdminHotel,
  createAdminHotel,
  createAdminRoomType,
  getAdminHotels,
  searchAdminClaimHotels,
  updateAdminHotel,
  updateAdminRoomType,
} from '../api/hotelApi';
import Nav1 from '../components/Nav1/Nav1';
import styles from './AdminHotelPage.module.css';

const emptyHotelForm = { name: '', province: '', city: '' };
const emptyTypeForm = { roomType: '', price: '', service: '', roomStart: '401', roomCount: '3' };

const AdminHotelPage = () => {
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState(null);
  const [createForm, setCreateForm] = useState(emptyHotelForm);
  const [editHotelForm, setEditHotelForm] = useState(emptyHotelForm);
  const [typeForm, setTypeForm] = useState(emptyTypeForm);
  const [claimHotelId, setClaimHotelId] = useState('');
  const [claimKeyword, setClaimKeyword] = useState('');
  const [claimCandidates, setClaimCandidates] = useState([]);
  const [selectedClaimHotel, setSelectedClaimHotel] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const selectedHotel = useMemo(
    () => hotels.find((hotel) => hotel.id === selectedHotelId) || hotels[0] || null,
    [hotels, selectedHotelId]
  );

  const loadHotels = async () => {
    setPageLoading(true);
    try {
      const res = await getAdminHotels();
      const list = res.code === 200 && Array.isArray(res.data) ? res.data : [];
      setHotels(list);
      setSelectedHotelId((current) => current || list[0]?.id || null);
    } catch {
      setMessage('旗下酒店加载失败，请稍后重试');
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    loadHotels();
  }, []);

  useEffect(() => {
    if (selectedHotel) {
      setEditHotelForm({
        name: selectedHotel.name || '',
        province: selectedHotel.province || '',
        city: selectedHotel.city || '',
      });
    }
  }, [selectedHotel]);

  const runAction = async (action, successMessage) => {
    setLoading(true);
    setMessage('');
    try {
      const res = await action();
      setMessage(res.code === 200 ? (res.msg || successMessage) : (res.msg || '操作失败'));
      if (res.code === 200) {
        await loadHotels();
      }
      return res;
    } catch (error) {
      setMessage(error?.msg || '网络错误，请稍后重试');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHotel = async (event) => {
    event.preventDefault();
    const res = await runAction(
      () => createAdminHotel(createForm.name, createForm.province, createForm.city),
      '酒店已新建'
    );
    if (res?.code === 200) {
      setCreateForm(emptyHotelForm);
      setSelectedHotelId(res.data?.id || res.data?.hotelId || null);
    }
  };

  const handleSearchClaimHotels = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await searchAdminClaimHotels(claimKeyword);
      const list = res.code === 200 && Array.isArray(res.data) ? res.data : [];
      setClaimCandidates(list);
      setSelectedClaimHotel(list[0] || null);
      setClaimHotelId(list[0]?.id ? String(list[0].id) : '');
      if (list.length === 0) {
        setMessage('没有找到匹配的酒店');
      }
    } catch (error) {
      setMessage(error?.msg || '搜索酒店失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (event) => {
    event.preventDefault();
    const hotelId = Number(selectedClaimHotel?.id || claimHotelId);
    if (!Number.isInteger(hotelId) || hotelId <= 0) {
      setMessage('请先搜索并选择要申领的酒店，或输入有效酒店 ID');
      return;
    }
    const res = await runAction(() => claimAdminHotel(hotelId), '酒店已申领');
    if (res?.code === 200) {
      setClaimHotelId('');
      setClaimKeyword('');
      setClaimCandidates([]);
      setSelectedClaimHotel(null);
      setSelectedHotelId(res.data?.id || hotelId);
    }
  };

  const handleUpdateHotel = async (event) => {
    event.preventDefault();
    if (!selectedHotel) return;
    await runAction(
      () => updateAdminHotel(selectedHotel.id, editHotelForm.name, editHotelForm.province, editHotelForm.city),
      '酒店信息已更新'
    );
  };

  const handleUpdateType = async (type) => {
    if (!selectedHotel) return;
    await runAction(
      () => updateAdminRoomType(selectedHotel.id, type.id, type.roomType, type.price, type.service),
      '房型信息已更新'
    );
  };

  const handleTypeField = (typeId, field, value) => {
    setHotels((current) => current.map((hotel) => {
      if (hotel.id !== selectedHotel?.id) return hotel;
      return {
        ...hotel,
        types: (hotel.types || []).map((type) => (
          type.id === typeId ? { ...type, [field]: value } : type
        )),
      };
    }));
  };

  const handleCreateType = async (event) => {
    event.preventDefault();
    if (!selectedHotel) return;
    const res = await runAction(
      () => createAdminRoomType(
        selectedHotel.id,
        typeForm.roomType,
        Number(typeForm.price),
        typeForm.service,
        Number(typeForm.roomStart),
        Number(typeForm.roomCount)
      ),
      '房型已新增'
    );
    if (res?.code === 200) {
      setTypeForm(emptyTypeForm);
    }
  };

  const handleAddRooms = async (type) => {
    if (!selectedHotel) return;
    const roomStart = window.prompt('请输入新增房间起始房号', '501');
    if (roomStart === null) return;
    const roomCount = window.prompt('请输入新增房间数量', '1');
    if (roomCount === null) return;
    await runAction(
      () => addAdminRooms(selectedHotel.id, type.id, Number(roomStart), Number(roomCount)),
      '房间已新增'
    );
  };

  const selectClaimHotel = (hotel) => {
    setSelectedClaimHotel(hotel);
    setClaimHotelId(String(hotel.id));
  };

  return (
    <>
      <Nav1 showBack />
      <main className={styles.page}>
        <section className={styles.panel}>
          <div className={styles.header}>
            <p>管理员工作台</p>
            <h1>旗下酒店管理</h1>
            <span>查看经营数据、维护酒店资料、调整房型价格与服务。</span>
          </div>

          {message && <div className={styles.message}>{message}</div>}

          <div className={styles.topGrid}>
            <form className={styles.card} onSubmit={handleCreateHotel}>
              <h2>新建酒店</h2>
              <input value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="酒店名称" />
              <input value={createForm.province} onChange={(e) => setCreateForm({ ...createForm, province: e.target.value })} placeholder="省份，如 广东省" />
              <input value={createForm.city} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })} placeholder="城市，如 深圳市" />
              <button type="submit" disabled={loading}>新建并申领</button>
            </form>

            <form className={styles.card} onSubmit={handleClaim}>
              <h2>申领已有酒店</h2>
              <p>通过酒店名称模糊搜索，预览房型、房间和订单情况后再申领；每家酒店只能被一个管理员申领。</p>
              <div className={styles.claimSearch}>
                <input value={claimKeyword} onChange={(e) => setClaimKeyword(e.target.value)} placeholder="输入酒店名称关键词" />
                <button type="button" disabled={loading} onClick={handleSearchClaimHotels}>搜索</button>
              </div>
              <input type="number" min="1" value={claimHotelId} onChange={(e) => setClaimHotelId(e.target.value)} placeholder="也可以直接输入酒店 ID" />
              {claimCandidates.length > 0 && (
                <div className={styles.claimResults}>
                  {claimCandidates.map((hotel) => (
                    <button
                      type="button"
                      key={hotel.id}
                      className={`${styles.claimItem} ${selectedClaimHotel?.id === hotel.id ? styles.activeClaimItem : ''}`}
                      onClick={() => selectClaimHotel(hotel)}
                    >
                      <strong>{hotel.name}</strong>
                      <span>#{hotel.id} · {hotel.province}{hotel.city} · {hotel.typeCount || 0} 种房型 · {hotel.roomCount || 0} 间房</span>
                      <em className={hotel.claimable ? styles.claimable : styles.claimed}>
                        {hotel.claimedByCurrentAdmin ? '已由你申领' : hotel.claimed ? '已被申领' : '可申领'}
                      </em>
                    </button>
                  ))}
                </div>
              )}
              {selectedClaimHotel && (
                <div className={styles.claimPreview}>
                  <strong>{selectedClaimHotel.name}</strong>
                  <span>{selectedClaimHotel.province}{selectedClaimHotel.city} · 累计订单 {selectedClaimHotel.totalOrders || 0} · 估算营收 ¥{Number(selectedClaimHotel.totalRevenue || 0).toFixed(2)}</span>
                  <span>房型：{(selectedClaimHotel.types || []).map((type) => `${type.roomType} ¥${type.price}`).join(' / ') || '暂无房型'}</span>
                </div>
              )}
              <button type="submit" disabled={loading || (selectedClaimHotel && selectedClaimHotel.claimed && !selectedClaimHotel.claimedByCurrentAdmin)}>申领酒店</button>
            </form>
          </div>

          <section className={styles.manageArea}>
            <aside className={styles.hotelList}>
              <div className={styles.sectionHead}>
                <h2>我的酒店</h2>
                <button type="button" onClick={loadHotels}>刷新</button>
              </div>
              {pageLoading && <p className={styles.empty}>加载中...</p>}
              {!pageLoading && hotels.length === 0 && <p className={styles.empty}>暂无旗下酒店，请先新建或申领。</p>}
              {hotels.map((hotel) => (
                <button
                  key={hotel.id}
                  type="button"
                  className={`${styles.hotelItem} ${selectedHotel?.id === hotel.id ? styles.activeHotel : ''}`}
                  onClick={() => setSelectedHotelId(hotel.id)}
                >
                  <strong>{hotel.name}</strong>
                  <span>#{hotel.id} · {hotel.province}{hotel.city}</span>
                </button>
              ))}
            </aside>

            {selectedHotel && (
              <section className={styles.dashboard}>
                <div className={styles.hotelTitle}>
                  <div>
                    <p>当前管理</p>
                    <h2>{selectedHotel.name}</h2>
                    <span>{selectedHotel.province}{selectedHotel.city} · 酒店ID #{selectedHotel.id}</span>
                  </div>
                </div>

                <div className={styles.metricGrid}>
                  <div><span>房型数</span><strong>{selectedHotel.typeCount || 0}</strong></div>
                  <div><span>房间数</span><strong>{selectedHotel.roomCount || 0}</strong></div>
                  <div><span>有效订单</span><strong>{selectedHotel.activeOrders || 0}</strong></div>
                  <div><span>累计订单</span><strong>{selectedHotel.totalOrders || 0}</strong></div>
                  <div><span>估算营收</span><strong>¥{Number(selectedHotel.totalRevenue || 0).toFixed(2)}</strong></div>
                </div>

                <form className={styles.editHotelForm} onSubmit={handleUpdateHotel}>
                  <h3>酒店资料</h3>
                  <input value={editHotelForm.name} onChange={(e) => setEditHotelForm({ ...editHotelForm, name: e.target.value })} placeholder="酒店名称" />
                  <input value={editHotelForm.province} onChange={(e) => setEditHotelForm({ ...editHotelForm, province: e.target.value })} placeholder="省份" />
                  <input value={editHotelForm.city} onChange={(e) => setEditHotelForm({ ...editHotelForm, city: e.target.value })} placeholder="城市" />
                  <button type="submit" disabled={loading}>保存酒店资料</button>
                </form>

                <div className={styles.typeSection}>
                  <h3>房型价格与服务</h3>
                  {(selectedHotel.types || []).map((type) => (
                    <div className={styles.typeRow} key={type.id}>
                      <input value={type.roomType || ''} onChange={(e) => handleTypeField(type.id, 'roomType', e.target.value)} />
                      <input type="number" min="0" step="0.01" value={type.price} onChange={(e) => handleTypeField(type.id, 'price', e.target.value)} />
                      <input value={type.service || ''} onChange={(e) => handleTypeField(type.id, 'service', e.target.value)} placeholder="服务说明" />
                      <div className={styles.typeStats}>
                        <span>{type.roomCount || 0} 间</span>
                        <span>{type.activeOrders || 0} 有效单</span>
                        <span>¥{Number(type.revenue || 0).toFixed(2)}</span>
                      </div>
                      <button type="button" disabled={loading} onClick={() => handleUpdateType(type)}>保存</button>
                      <button type="button" disabled={loading} onClick={() => handleAddRooms(type)}>加房间</button>
                    </div>
                  ))}
                </div>

                <form className={styles.newTypeForm} onSubmit={handleCreateType}>
                  <h3>新增房型</h3>
                  <input value={typeForm.roomType} onChange={(e) => setTypeForm({ ...typeForm, roomType: e.target.value })} placeholder="房型名称" />
                  <input type="number" min="0" step="0.01" value={typeForm.price} onChange={(e) => setTypeForm({ ...typeForm, price: e.target.value })} placeholder="每晚价格" />
                  <input value={typeForm.service} onChange={(e) => setTypeForm({ ...typeForm, service: e.target.value })} placeholder="服务说明" />
                  <input type="number" min="1" value={typeForm.roomStart} onChange={(e) => setTypeForm({ ...typeForm, roomStart: e.target.value })} placeholder="起始房号" />
                  <input type="number" min="1" max="50" value={typeForm.roomCount} onChange={(e) => setTypeForm({ ...typeForm, roomCount: e.target.value })} placeholder="房间数量" />
                  <button type="submit" disabled={loading}>新增房型</button>
                </form>
              </section>
            )}
          </section>
        </section>
      </main>
    </>
  );
};

export default AdminHotelPage;
