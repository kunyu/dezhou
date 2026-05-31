const storage = {
  // 获取所有房间
  getRooms() {
    return wx.getStorageSync('rooms') || []
  },

  // 添加房间
  addRoom(room) {
    const rooms = this.getRooms()
    rooms.push({
      id: Date.now(),
      createTime: new Date().toISOString(),
      players: [],
      records: [],
      chipAmount: room.chipAmount, // 每手码量
      ...room
    })
    wx.setStorageSync('rooms', rooms)
    return rooms
  },

  // 更新房间信息
  updateRoom(roomId, data) {
    let rooms = this.getRooms()
    rooms = rooms.map(room => {
      if (room.id === roomId) {
        return { ...room, ...data }
      }
      return room
    })
    wx.setStorageSync('rooms', rooms)
    return rooms
  },

  // 添加玩家
  addPlayer(roomId, player) {
    const rooms = this.getRooms()
    const room = rooms.find(r => r.id === roomId)
    if (room) {
      room.players.push({
        id: Date.now(),
        name: player.name,
        totalAmount: 0,
        chips: player.chips, // 带入手数
        currentAmount: player.chips * room.chipAmount // 当前码量，初始等于买入金额
      })
      wx.setStorageSync('rooms', rooms)
    }
    return rooms
  },

  // 添加游戏记录
  addRecord(roomId, record) {
    const rooms = this.getRooms()
    const room = rooms.find(r => r.id === roomId)
    if (room) {
      // 计算每个玩家的实际输赢
      const details = record.details.map(detail => ({
        ...detail,
        chips: detail.amount / room.chipAmount, // 计算手数
        amount: detail.amount
      }))

      room.records.push({
        id: Date.now(),
        time: new Date().toISOString(),
        details
      })

      // 更新玩家总金额和手数
      details.forEach(detail => {
        const player = room.players.find(p => p.id === detail.playerId)
        if (player) {
          player.totalAmount += detail.amount
          player.chips += detail.chips
        }
      })
      wx.setStorageSync('rooms', rooms)
    }
    return rooms
  }
}

export default storage 