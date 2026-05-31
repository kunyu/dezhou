// 存储工具类 - 支持多用户数据隔离
const storage = {
  // 获取当前用户的房间数据key
  getUserKey() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
      throw new Error('用户未登录');
    }
    return `rooms_${currentUser}`;
  },

  // 获取所有房间
  getRooms() {
    try {
      const rooms = localStorage.getItem(this.getUserKey());
      return rooms ? JSON.parse(rooms) : [];
    } catch (e) {
      return [];
    }
  },

  // 添加房间
  addRoom(room) {
    const rooms = this.getRooms();
    rooms.push({
      id: Date.now(),
      createTime: new Date().toISOString(),
      players: [],
      records: [],
      chipAmount: room.chipAmount,
      name: room.name,
      logo: room.logo || ''
    });
    localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    return rooms;
  },

  // 更新房间信息
  updateRoom(roomId, data) {
    let rooms = this.getRooms();
    rooms = rooms.map(room => {
      if (room.id === roomId) {
        return { ...room, ...data };
      }
      return room;
    });
    localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    return rooms;
  },

  // 添加玩家
  addPlayer(roomId, player) {
    const rooms = this.getRooms();
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      room.players.push({
        id: Date.now(),
        name: player.name,
        totalAmount: 0,
        chips: player.chips,
        currentAmount: player.chips * room.chipAmount
      });
      localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    }
    return rooms;
  },

  // 添加游戏记录
  addRecord(roomId, record) {
    const rooms = this.getRooms();
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      const details = record.details.map(detail => ({
        ...detail,
        chips: detail.amount / room.chipAmount,
        amount: detail.amount
      }));

      room.records.push({
        id: Date.now(),
        time: new Date().toISOString(),
        details
      });

      details.forEach(detail => {
        const player = room.players.find(p => p.id === detail.playerId);
        if (player) {
          player.totalAmount += detail.amount;
          player.chips += detail.chips;
        }
      });
      localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    }
    return rooms;
  }
};


