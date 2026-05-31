import storage from '../../utils/storage'
import auth from '../../utils/auth'

Page({
  data: {
    rooms: [],
    showCreateModal: false,
    newRoom: {
      name: '',
      chipAmount: '',
      logo: ''
    }
  },

  onLoad() {
    // 检查登录状态
    auth.checkLogin().then(() => {
      this.loadRooms()
    }).catch(err => {
      console.error('登录失败:', err);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    });
  },

  onShow() {
    this.loadRooms()
  },

  // 加载房间列表
  loadRooms() {
    const rooms = storage.getRooms()
    this.setData({ rooms })
  },

  // 显示创建房间弹窗
  showCreateRoom() {
    this.setData({
      showCreateModal: true
    })
  },

  // 关闭创建房间弹窗
  hideCreateRoom() {
    this.setData({
      showCreateModal: false,
      newRoom: {
        name: '',
        chipAmount: '',
        logo: ''
      }
    })
  },

  // 输入房间名称
  onInputRoomName(e) {
    this.setData({
      newRoom: {
        ...this.data.newRoom,
        name: e.detail.value
      }
    })
  },

  // 输入码量
  onInputChipAmount(e) {
    this.setData({
      newRoom: {
        ...this.data.newRoom,
        chipAmount: e.detail.value
      }
    })
  },

  // 选择logo图片
  chooseLogo() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const { newRoom } = this.data
        newRoom.logo = res.tempFilePaths[0]
        this.setData({ newRoom })
      }
    })
  },

  // 创建房间
  createRoom() {
    const { name, chipAmount } = this.data.newRoom
    if (!name.trim()) {
      wx.showToast({
        title: '请输入房间名称',
        icon: 'none'
      })
      return
    }

    if (!chipAmount) {
      wx.showToast({
        title: '请输入每手码量',
        icon: 'none'
      })
      return
    }

    storage.addRoom({
      name: name.trim(),
      chipAmount: parseFloat(chipAmount),
      logo: this.data.newRoom.logo,
      createTime: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    })

    this.hideCreateRoom()
    this.loadRooms()
    
    wx.showToast({
      title: '创建成功',
      icon: 'success'
    })
  },

  // 进入房间
  enterRoom(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/room/room?id=${id}`
    })
  }
}) 