import auth from './utils/auth'

App({
  onLaunch: function () {
    // 初始化本地存储
    const rooms = wx.getStorageSync('rooms') || []
    if (!rooms.length) {
      wx.setStorageSync('rooms', [])
    }

    // 检查登录状态
    this.checkLoginStatus();
  },

  // 检查登录状态
  checkLoginStatus() {
    auth.checkLogin().catch(err => {
      console.error('登录失败:', err);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    });
  },

  globalData: {
    userInfo: null,
    // 获取用户信息
    getUserInfo() {
      return wx.getStorageSync('userInfo') || null;
    },
    // 设置用户信息
    setUserInfo(userInfo) {
      this.userInfo = userInfo;
      wx.setStorageSync('userInfo', userInfo);
    }
  }
}) 