// React 版存储工具：从 js/utils/storage.js 迁移
const storage = {
  getUserKey() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
      throw new Error('用户未登录');
    }
    return `rooms_${currentUser}`;
  },

  getRooms() {
    try {
      const rooms = localStorage.getItem(this.getUserKey());
      return rooms ? JSON.parse(rooms) : [];
    } catch {
      return [];
    }
  },

  addRoom(room) {
    const rooms = this.getRooms();
    rooms.push({
      id: Date.now(),
      createTime: new Date().toISOString(),
      players: [],
      records: [],
      chipAmount: room.chipAmount,
      name: room.name,
      logo: room.logo || '',
    });
    localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    return rooms;
  },

  updateRoom(roomId, data) {
    let rooms = this.getRooms();
    rooms = rooms.map((room) => (room.id === roomId ? { ...room, ...data } : room));
    localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    return rooms;
  },

  addPlayer(roomId, player) {
    const rooms = this.getRooms();
    const room = rooms.find((r) => r.id === roomId);
    if (room) {
      room.players.push({
        id: Date.now(),
        name: player.name,
        totalAmount: 0,
        chips: player.chips,
        currentAmount: player.chips * room.chipAmount,
      });
      localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    }
    return rooms;
  },

  addRecord(roomId, record) {
    const rooms = this.getRooms();
    const room = rooms.find((r) => r.id === roomId);
    if (room) {
      const details = record.details.map((detail) => ({
        ...detail,
        chips: detail.amount / room.chipAmount,
        amount: detail.amount,
      }));

      room.records.push({
        id: Date.now(),
        time: new Date().toISOString(),
        details,
      });

      details.forEach((detail) => {
        const player = room.players.find((p) => p.id === detail.playerId);
        if (player) {
          player.totalAmount += detail.amount;
          player.chips += detail.chips;
        }
      });
      localStorage.setItem(this.getUserKey(), JSON.stringify(rooms));
    }
    return rooms;
  },
};

export default storage;


