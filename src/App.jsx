import React, { useState, useEffect, useMemo } from 'react';
import auth from './utils/auth.js';
import storage from './utils/storage.js';

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    auth
      .login(username, password)
      .then((userInfo) => {
        onLogin(userInfo);
      })
      .catch((err) => {
        setError(err.message || '登录失败');
      });
  };

  return (
    <div id="login-page" className="page active">
      <div className="login-container">
        <h1 className="login-title">德州扑克记账本</h1>
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="text"
              placeholder="请输入账号"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="login-btn">
            登录
          </button>
        </form>
        <div className="error-message">{error}</div>
      </div>
    </div>
  );
}

function IndexPage({ onEnterRoom, onLogout }) {
  const [rooms, setRooms] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [chipAmount, setChipAmount] = useState('');

  const loadRooms = () => {
    try {
      const data = storage.getRooms();
      setRooms(data);
    } catch {
      setRooms([]);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const handleCreate = () => {
    const name = roomName.trim();
    const amount = parseFloat(chipAmount);
    if (!name || !amount) {
      window.alert('请填写完整信息');
      return;
    }
    storage.addRoom({ name, chipAmount: amount });
    setRoomName('');
    setChipAmount('');
    setShowModal(false);
    loadRooms();
  };

  const formatTime = (timeStr) => {
    const date = new Date(timeStr);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${y}/${m}/${d} ${hh}:${mm}`;
  };

  return (
    <>
      <div id="index-page" className="page active">
        <div className="header">
          <h2>房间列表</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              创建房间
            </button>
            <button type="button" className="btn-link" onClick={onLogout}>
              退出
            </button>
          </div>
        </div>
        <div className="room-list">
          {rooms.length === 0 && (
            <div className="empty-state">暂无房间，点击创建房间开始</div>
          )}
          {rooms.map((room) => (
            <div
              key={room.id}
              className="room-item"
              onClick={() => onEnterRoom(room.id)}
            >
              <div className="room-info">
                <h3>{room.name}</h3>
                <p className="room-meta">
                  <span>每手码量: {room.chipAmount}</span>
                  <span>{room.players?.length || 0}名玩家</span>
                  <span>{room.records?.length || 0}局记录</span>
                </p>
                <p className="room-time">{formatTime(room.createTime)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="modal" style={{ display: 'flex' }}>
          <div className="modal-content">
            <div className="modal-header">
              <h3>创建房间</h3>
              <span className="modal-close" onClick={() => setShowModal(false)}>
                &times;
              </span>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>房间名称</label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="请输入房间名称"
                />
              </div>
              <div className="form-group">
                <label>每手码量</label>
                <input
                  type="number"
                  value={chipAmount}
                  onChange={(e) => setChipAmount(e.target.value)}
                  placeholder="请输入每手码量"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>
                取消
              </button>
              <button className="btn-confirm" onClick={handleCreate}>
                确认
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RoomPage({ roomId, onBack }) {
  const [room, setRoom] = useState(null);

  useEffect(() => {
    const rooms = storage.getRooms();
    const r = rooms.find((item) => item.id === roomId);
    if (!r) {
      window.alert('房间不存在');
      onBack();
    } else {
      setRoom(JSON.parse(JSON.stringify(r)));
    }
  }, [roomId, onBack]);

  const saveRoom = (updated) => {
    setRoom(updated);
    storage.updateRoom(roomId, updated);
  };

  const calculatePlayerProfit = (player, chipAmount) => {
    const buyInAmount = player.chips * chipAmount;
    player.totalAmount = player.currentAmount - buyInAmount;
  };

  const stats = useMemo(() => {
    if (!room) return { totalWin: 0, totalLoss: 0, difference: 0, status: '账平' };
    let totalWin = 0;
    let totalLoss = 0;
    room.players.forEach((p) => {
      if (p.totalAmount > 0) totalWin += p.totalAmount;
      else totalLoss += Math.abs(p.totalAmount);
    });
    const difference = totalWin - totalLoss;
    const status = Math.abs(difference) < 0.01 ? '账平' : '账不平';
    return { totalWin, totalLoss, difference, status };
  }, [room]);

  if (!room) {
    return (
      <div id="room-page" className="page active">
        <div className="header">
          <button className="btn-back" onClick={onBack}>
            返回
          </button>
          <h2>房间详情</h2>
        </div>
        <div id="room-content">加载中...</div>
      </div>
    );
  }

  const handleChipAmountBlur = (e) => {
    const newAmount = parseFloat(e.target.value);
    if (!newAmount || newAmount <= 0) return;
    const updated = {
      ...room,
      chipAmount: newAmount,
      players: room.players.map((p) => ({ ...p })),
    };
    updated.players.forEach((player) => {
      player.currentAmount = player.chips * newAmount;
      calculatePlayerProfit(player, newAmount);
    });
    saveRoom(updated);
  };

  const handleAddPlayer = () => {
    const name = window.prompt('请输入玩家昵称:');
    if (!name || !name.trim()) return;
    const chipsStr = window.prompt('请输入带入手数:', '1');
    const chips = parseInt(chipsStr, 10) || 1;
    const newPlayer = {
      id: Date.now(),
      name: name.trim(),
      totalAmount: 0,
      chips,
      currentAmount: chips * room.chipAmount,
    };
    const updated = { ...room, players: [...room.players, newPlayer] };
    saveRoom(updated);
  };

  const handleClearAll = () => {
    if (!window.confirm('确定要清除所有数据吗？')) return;
    const updated = { ...room, players: [], records: [] };
    saveRoom(updated);
  };

  const handleNicknameBlur = (playerId, value) => {
    const newName = value.trim();
    if (!newName) return;
    const updated = { ...room, players: room.players.map((p) => ({ ...p })) };
    const player = updated.players.find((p) => p.id === playerId);
    if (player) {
      player.name = newName;
      saveRoom(updated);
    }
  };

  const handleChipsChange = (playerId, action) => {
    const updated = { ...room, players: room.players.map((p) => ({ ...p })) };
    const player = updated.players.find((p) => p.id === playerId);
    if (!player) return;
    if (action === 'minus' && player.chips > 0) player.chips -= 1;
    if (action === 'plus') player.chips += 1;
    player.currentAmount = player.chips * updated.chipAmount;
    calculatePlayerProfit(player, updated.chipAmount);
    saveRoom(updated);
  };

  const handleAmountBlur = (playerId, value) => {
    const newAmount = parseFloat(value) || 0;
    const updated = { ...room, players: room.players.map((p) => ({ ...p })) };
    const player = updated.players.find((p) => p.id === playerId);
    if (!player) return;
    player.currentAmount = newAmount;
    calculatePlayerProfit(player, updated.chipAmount);
    saveRoom(updated);
  };

  const handleDeletePlayer = (playerId) => {
    if (!window.confirm('确定要删除该玩家吗？')) return;
    const updated = {
      ...room,
      players: room.players.filter((p) => p.id !== playerId),
      records: room.records.filter(
        (record) => !record.details?.some((d) => d.playerId === playerId),
      ),
    };
    saveRoom(updated);
  };

  const { totalWin, totalLoss, difference, status } = stats;

  return (
    <div id="room-page" className="page active">
      <div className="header">
        <button className="btn-back" onClick={onBack}>
          返回
        </button>
        <h2>{room.name}</h2>
      </div>
      <div id="room-content">
        <div className="top-section">
          <div className="room-banner">
            <img src="images/dp.jpeg" alt="房间图片" className="banner-image" />
          </div>
          <div className="room-info">
            <div className="chip-info">
              <label className="label">
                每手码量 <span className="edit-hint">(点击编辑)</span>
              </label>
              <div className="amount-input-box">
                <input
                  type="number"
                  className="amount-input"
                  defaultValue={room.chipAmount}
                  onBlur={handleChipAmountBlur}
                />
                <button className="add-btn" onClick={handleAddPlayer}>
                  新人上桌
                </button>
              </div>
              <p className="tip-text">
                点击昵称和码量可进行修改，牌局结束后输入每人剩余码量将自动计算盈亏。
              </p>
            </div>
          </div>
        </div>

        <div className="player-table">
          <div className="table-header">
            <span className="col-nickname">昵称</span>
            <span className="col-chips">手数</span>
            <span className="col-amount">码量</span>
            <span className="col-profit">盈亏</span>
            <span className="col-action">操作</span>
          </div>
          <div id="player-list">
            {room.players.map((player) => (
              <div key={player.id} className="player-item">
                <input
                  type="text"
                  className="col-nickname nickname-input"
                  defaultValue={player.name}
                  onBlur={(e) => handleNicknameBlur(player.id, e.target.value)}
                />
                <div className="col-chips">
                  <span
                    className="minus"
                    onClick={() => handleChipsChange(player.id, 'minus')}
                  >
                    -
                  </span>
                  <span className="chips-value">{player.chips}</span>
                  <span
                    className="plus"
                    onClick={() => handleChipsChange(player.id, 'plus')}
                  >
                    +
                  </span>
                </div>
                <input
                  type="number"
                  className="col-amount amount-input"
                  defaultValue={player.currentAmount}
                  onBlur={(e) => handleAmountBlur(player.id, e.target.value)}
                />
                <span
                  className={
                    'col-profit ' + (player.totalAmount >= 0 ? 'profit' : 'loss')
                  }
                >
                  {player.totalAmount >= 0 ? '+' : ''}
                  {player.totalAmount}
                </span>
                <span className="col-action">
                  <button
                    className="delete-btn"
                    onClick={() => handleDeletePlayer(player.id)}
                  >
                    清除
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="statistics" id="statistics">
          <div className="stat-item">
            <span className="label">总水上</span>
            <span className="value">{totalWin.toFixed(0)}</span>
          </div>
          <div className="stat-item">
            <span className="label">总水下</span>
            <span className="value">{totalLoss.toFixed(0)}</span>
          </div>
          <div className="stat-item">
            <span className="label">水上-水下</span>
            <span className="value">{difference.toFixed(0)}</span>
          </div>
          <div className="stat-item">
            <span className="label">{status}</span>
            <span className={'value ' + (status === '账不平' ? 'error' : '')}>
              {status}
            </span>
          </div>
        </div>

        <div className="clear-all-data">
          <p className="clear-tip">数据自动保存本地，重启浏览器不会丢失</p>
          <button className="clear-btn" onClick={handleClearAll}>
            清除数据
          </button>
        </div>
      </div>
    </div>
  );
}

function StatisticsPage({ onLogout }) {
  const [players, setPlayers] = useState([]);
  const [selectedName, setSelectedName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const rooms = storage.getRooms();
    const map = new Map();
    rooms.forEach((room) => {
      room.players.forEach((player) => {
        if (!map.has(player.name)) {
          map.set(player.name, { name: player.name, id: player.id, roomRecords: [] });
        }
        map.get(player.name).roomRecords.push({
          roomId: room.id,
          roomName: room.name,
          createTime: room.createTime,
          amount: player.totalAmount || 0,
        });
      });
    });
    const list = Array.from(map.values());
    list.forEach((p) => {
      p.roomRecords.sort((a, b) => new Date(a.createTime) - new Date(b.createTime));
      let acc = 0;
      p.roomRecords = p.roomRecords.map((r) => {
        acc += r.amount;
        return { ...r, accumulatedAmount: acc };
      });
      p.totalAmount = acc;
    });
    list.sort((a, b) => b.totalAmount - a.totalAmount);
    setPlayers(list);

    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 7);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  }, []);

  const filteredPlayer = useMemo(() => {
    if (!selectedName) return null;
    return players.find((p) => p.name === selectedName) || null;
  }, [players, selectedName]);

  const chartData = useMemo(() => {
    if (!filteredPlayer || !startDate || !endDate) return { dates: [], profits: [] };
    const dates = [];
    const profits = [];
    filteredPlayer.roomRecords.forEach((record) => {
      const date = record.createTime.split('T')[0];
      if (date >= startDate && date <= endDate) {
        dates.push(date);
        profits.push(record.accumulatedAmount);
      }
    });
    return { dates, profits };
  }, [filteredPlayer, startDate, endDate]);

  const { dates, profits } = chartData;

  useEffect(() => {
    const canvas = document.getElementById('profit-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = (canvas.width = canvas.offsetWidth || 320);
    const height = (canvas.height = 300);
    ctx.clearRect(0, 0, width, height);
    if (!dates.length) {
      ctx.fillStyle = '#999';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据', width / 2, height / 2);
      return;
    }
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxProfit = Math.max(...profits);
    const minProfit = Math.min(...profits);
    const range = maxProfit - minProfit || 1;

    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    ctx.strokeStyle = '#4171ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    dates.forEach((_, index) => {
      const x = padding + (index / (dates.length - 1 || 1)) * chartWidth;
      const y =
        height -
        padding -
        ((profits[index] - minProfit) / range) * chartHeight;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = '#4171ff';
    dates.forEach((_, index) => {
      const x = padding + (index / (dates.length - 1 || 1)) * chartWidth;
      const y =
        height -
        padding -
        ((profits[index] - minProfit) / range) * chartHeight;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [dates, profits]);

  const totalProfit = profits.length > 0 ? profits[profits.length - 1] : 0;
  const maxProfit = Math.max(...profits, 0);
  const maxLoss = Math.min(...profits, 0);

  return (
    <div id="statistics-page" className="page active">
      <div className="header">
        <h2>统计分析</h2>
        <button type="button" className="btn-link" onClick={onLogout}>
          退出
        </button>
      </div>
      <div id="statistics-content">
        <div className="filter-section">
          <div className="filter-item">
            <label>时间范围</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span>至</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="filter-item">
            <label>选择玩家</label>
            <select
              value={selectedName}
              onChange={(e) => setSelectedName(e.target.value)}
            >
              <option value="">全部玩家</option>
              {players.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="chart-section">
          <canvas id="profit-chart"></canvas>
        </div>
        <div className="stats-section" id="stats-section">
          {!selectedName && <p>请选择玩家</p>}
          {selectedName && (
            <>
              <div className="stat-item">
                <span className="label">总盈亏</span>
                <span
                  className={
                    'value ' + (totalProfit >= 0 ? 'profit' : 'loss')
                  }
                >
                  {totalProfit >= 0 ? '+' : ''}
                  {totalProfit.toFixed(0)}
                </span>
              </div>
              <div className="stat-item">
                <span className="label">最大盈利</span>
                <span className="value profit">
                  +{maxProfit.toFixed(0)}
                </span>
              </div>
              <div className="stat-item">
                <span className="label">最大亏损</span>
                <span className="value loss">
                  {maxLoss.toFixed(0)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function TabBar({ current, onChange }) {
  return (
    <div className="tab-bar">
      <div
        className={'tab-item ' + (current === 'index' ? 'active' : '')}
        onClick={() => onChange('index')}
      >
        <span>首页</span>
      </div>
      <div
        className={'tab-item ' + (current === 'statistics' ? 'active' : '')}
        onClick={() => onChange('statistics')}
      >
        <span>统计</span>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => auth.getUserInfo());
  const [page, setPage] = useState(() =>
    auth.checkLogin() ? 'index' : 'login',
  );
  const [currentRoomId, setCurrentRoomId] = useState(null);

  const handleLogout = () => {
    auth.logout();
    setUser(null);
    setPage('login');
  };

  if (page === 'login' || !user) {
    return (
      <LoginPage
        onLogin={(userInfo) => {
          setUser(userInfo);
          setPage('index');
        }}
      />
    );
  }

  let content = null;
  if (page === 'index') {
    content = (
      <IndexPage
        onEnterRoom={(roomId) => {
          setCurrentRoomId(roomId);
          setPage('room');
        }}
        onLogout={handleLogout}
      />
    );
  } else if (page === 'room') {
    content = (
      <RoomPage
        roomId={currentRoomId}
        onBack={() => setPage('index')}
      />
    );
  } else if (page === 'statistics') {
    content = <StatisticsPage onLogout={handleLogout} />;
  }

  return (
    <div id="app">
      {content}
      <TabBar current={page === 'room' ? 'index' : page} onChange={setPage} />
    </div>
  );
}


