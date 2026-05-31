import storage from '../../utils/storage'
import auth from '../../utils/auth'

Page({
  data: {
    room: null,
    showAddPlayerModal: false,
    newPlayerName: '',
    playerChips: '1', // 默认带入手数为1
    showRecordModal: false,
    playerAmounts: {} // 记录每个玩家的输赢金额
  },

  onLoad(options) {
    // 检查登录状态
    auth.checkLogin().then(() => {
      const { id } = options
      this.roomId = id
      this.loadRoom()
    }).catch(err => {
      console.error('登录失败:', err);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    });
  },

  // 加载房间信息
  loadRoom() {
    const rooms = storage.getRooms()
    const room = rooms.find(r => r.id === parseInt(this.roomId))
    this.setData({ room }, () => {
      this.calculateStatistics()
    })
  },

  // 显示添加玩家弹窗
  showAddPlayer() {
    this.setData({ showAddPlayerModal: true })
  },

  // 关闭添加玩家弹窗
  hideAddPlayer() {
    this.setData({
      showAddPlayerModal: false,
      newPlayerName: '',
      playerChips: '1' // 重置为默认值
    })
  },

  // 输入玩家名称
  onInputPlayerName(e) {
    this.setData({
      newPlayerName: e.detail.value
    })
  },

  // 输入带入手数
  onInputPlayerChips(e) {
    this.setData({
      playerChips: e.detail.value
    })
  },

  // 重置玩家名称
  resetPlayerName() {
    this.setData({
      newPlayerName: ''
    })
  },

  // 调整新玩家带入手数
  adjustNewPlayerChips(e) {
    const { action } = e.currentTarget.dataset
    let { playerChips } = this.data
    let chips = parseInt(playerChips || '1')
    
    if (action === 'minus' && chips > 1) {
      chips--
    } else if (action === 'plus') {
      chips++
    }
    
    this.setData({
      playerChips: chips.toString()
    })
  },

  // 添加玩家
  addPlayer() {
    const { newPlayerName, playerChips } = this.data
    if (!newPlayerName.trim()) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      })
      return
    }

    const chips = parseInt(playerChips || '1')
    storage.addPlayer(parseInt(this.roomId), {
      name: newPlayerName,
      chips
    })

    this.hideAddPlayer()
    this.loadRoom()
    
    wx.showToast({
      title: '添加成功',
      icon: 'success'
    })
  },

  // 显示记录游戏结果弹窗
  showRecord() {
    if (this.data.room.players.length < 2) {
      wx.showToast({
        title: '至少需要2名玩家',
        icon: 'none'
      })
      return
    }

    const playerAmounts = {}
    this.data.room.players.forEach(player => {
      playerAmounts[player.id] = ''
    })

    this.setData({
      showRecordModal: true,
      playerAmounts
    })
  },

  // 关闭记录游戏结果弹窗
  hideRecord() {
    this.setData({
      showRecordModal: false,
      playerAmounts: {}
    })
  },

  // 输入玩家金额
  onInputAmount(e) {
    const { playerid } = e.currentTarget.dataset
    const { playerAmounts } = this.data
    playerAmounts[playerid] = e.detail.value
    this.setData({ playerAmounts })
  },

  // 保存游戏记录
  saveRecord() {
    const { playerAmounts, room } = this.data
    
    // 验证所有玩家都已输入金额
    const amounts = Object.values(playerAmounts)
    if (amounts.some(amount => amount === '')) {
      wx.showToast({
        title: '请输入所有玩家金额',
        icon: 'none'
      })
      return
    }

    // 验证总和为0
    const total = amounts.reduce((sum, amount) => sum + parseFloat(amount), 0)
    if (Math.abs(total) > 0.01) { // 考虑浮点数精度问题
      wx.showToast({
        title: '总金额必须为0',
        icon: 'none'
      })
      return
    }

    // 保存记录
    const details = room.players.map(player => ({
      playerId: player.id,
      playerName: player.name,
      amount: parseFloat(playerAmounts[player.id])
    }))

    storage.addRecord(parseInt(this.roomId), {
      details
    })

    this.hideRecord()
    this.loadRoom()
    
    wx.showToast({
      title: '记录成功',
      icon: 'success'
    })
  },

  // 输入码量变化
  onAmountChange(e) {
    const { id } = e.currentTarget.dataset
    const newAmount = parseFloat(e.detail.value) || 0
    const { room } = this.data
    const player = room.players.find(p => p.id === parseInt(id))
    
    if (player) {
      // 直接更新码量
      player.currentAmount = newAmount
      // 计算盈亏
      this.calculatePlayerProfit(player)
      
      this.setData({ room }, () => {
        this.calculateStatistics()
      })
    }
  },

  // 码量输入框失去焦点时
  onAmountBlur(e) {
    const { id } = e.currentTarget.dataset
    const { room } = this.data
    const player = room.players.find(p => p.id === parseInt(id))
    
    if (player) {
      // 更新到存储
      storage.updateRoom(parseInt(this.roomId), room)
      
      // 强制更新显示
      this.setData({ room })
    }
  },

  // 计算玩家盈亏
  calculatePlayerProfit(player) {
    const { room } = this.data
    // 初始买入金额 = 手数 * 每手码量
    const buyInAmount = player.chips * room.chipAmount
    // 当前总金额就是输入的码量
    player.totalAmount = player.currentAmount - buyInAmount
  },

  // 修改调整手数方法
  adjustChips(e) {
    const { id, action } = e.currentTarget.dataset
    const { room } = this.data
    const player = room.players.find(p => p.id === parseInt(id))
    
    if (player) {
      if (action === 'minus' && player.chips > 0) {
        player.chips--
      } else if (action === 'plus') {
        player.chips++
      }
      
      // 更新当前码量为手数*每手码量
      player.currentAmount = player.chips * room.chipAmount
      // 计算玩家盈亏
      this.calculatePlayerProfit(player)
      
      storage.updateRoom(parseInt(this.roomId), room)
      this.setData({ room }, () => {
        this.calculateStatistics()
      })
    }
  },

  // 清除数据
  clearData() {
    wx.showModal({
      title: '提示',
      content: '确定要清除所有数据吗？',
      success: (res) => {
        if (res.confirm) {
          const { room } = this.data
          room.players = []
          room.records = []
          storage.updateRoom(parseInt(this.roomId), room)
          this.setData({ room }, () => {
            this.calculateStatistics()
          })
        }
      }
    })
  },

  // 联系客服
  contactService() {
    // 实现联系客服的逻辑
  },

  // 昵称修改失去焦点时
  onNicknameBlur(e) {
    const { id } = e.currentTarget.dataset
    const newName = e.detail.value.trim()
    const { room } = this.data
    const player = room.players.find(p => p.id === parseInt(id))
    
    if (player && newName) {
      player.name = newName
      storage.updateRoom(parseInt(this.roomId), room)
      this.setData({ room })
    }
  },

  // 计算统计数据
  calculateStatistics() {
    const { room } = this.data
    let totalWin = 0  // 总水上
    let totalLoss = 0 // 总水下
    
    room.players.forEach(player => {
      if (player.totalAmount > 0) {
        totalWin += player.totalAmount
      } else {
        totalLoss += Math.abs(player.totalAmount)
      }
    })
    
    const difference = totalWin - totalLoss
    const isBalanced = Math.abs(difference) < 0.01 // 考虑浮点数精度
    
    this.setData({
      statistics: {
        totalWin,
        totalLoss,
        difference,
        status: isBalanced ? '账平' : '账不平'
      }
    })
  },

  // 删除单个玩家
  deletePlayer(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '提示',
      content: '确定要删除该玩家的数据吗？',
      success: (res) => {
        if (res.confirm) {
          const { room } = this.data
          // 找到并删除玩家
          const playerIndex = room.players.findIndex(p => p.id === parseInt(id))
          if (playerIndex > -1) {
            room.players.splice(playerIndex, 1)
            // 同时删除该玩家的所有记录
            room.records = room.records.filter(record => 
              !record.details.some(detail => detail.playerId === parseInt(id))
            )
            storage.updateRoom(parseInt(this.roomId), room)
            this.setData({ room }, () => {
              this.calculateStatistics()
            })
          }
        }
      }
    })
  },

  // 清除所有数据
  clearAllData() {
    wx.showModal({
      title: '提示',
      content: '确定要清除所有数据吗？清除后无法恢复',
      success: (res) => {
        if (res.confirm) {
          const { room } = this.data
          room.players = []
          room.records = []
          storage.updateRoom(parseInt(this.roomId), room)
          this.setData({ room }, () => {
            this.calculateStatistics()
          })
          
          wx.showToast({
            title: '已清除所有数据',
            icon: 'success'
          })
        }
      }
    })
  },

  // 编辑每手码量
  editChipAmount() {
    const that = this;
    wx.showModal({
      title: '修改每手码量',
      editable: true,
      placeholderText: '请输入新的码量',
      success(res) {
        if (res.confirm) {
          const newAmount = parseInt(res.content);
          if (isNaN(newAmount) || newAmount <= 0) {
            wx.showToast({
              title: '请输入有效的码量',
              icon: 'none'
            });
            return;
          }
          
          // 更新房间码量
          const room = that.data.room;
          room.chipAmount = newAmount;
          
          // 重新计算每个玩家的盈亏
          room.players.forEach(player => {
            // 更新当前码量为手数*每手码量
            player.currentAmount = player.chips * newAmount;
            // 计算玩家盈亏
            that.calculatePlayerProfit(player);
          });
          
          that.setData({
            room
          }, () => {
            // 重新计算统计数据
            that.calculateStatistics();
            // 保存到本地存储
            storage.updateRoom(parseInt(that.roomId), room);
            
            wx.showToast({
              title: '修改成功',
              icon: 'success'
            });
          });
        }
      }
    });
  },
}) 