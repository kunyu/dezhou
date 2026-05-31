import config from './config'

const auth = {
  // 检查登录状态
  checkLogin() {
    return new Promise((resolve, reject) => {
      const token = wx.getStorageSync('token');
      if (token) {
        // 检查是否需要手机号授权
        const userInfo = wx.getStorageSync('userInfo');
        console.log("mobile",userInfo.mobile);
        if (!userInfo?.mobile) {
          console.log("需要授权");
          this.showPhoneAuth();
        }
        resolve(true);
      } else {
        this.silentLogin()
          .then(() => resolve(true))
          .catch(err => reject(err));
      }
    });
  },

  // 显示手机号授权弹窗
  showPhoneAuth() {
    // 使用页面跳转到授权页
    wx.navigateTo({
      url: '/pages/auth/phone',
      fail: (err) => {
        console.error('跳转失败:', err);
        // 如果跳转失败，尝试重定向
        wx.redirectTo({
          url: '/pages/auth/phone'
        });
      }
    });
  },

  // 更新手机号
  updatePhoneNumber(data) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${config.BASE_URL}/api/wx/phone`,
        method: 'POST',
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('token')}`
        },
        data: {
          code: data.code
        },
        success: (res) => {
          if (res.data.mobile) {
            // 更新本地用户信息
            const userInfo = wx.getStorageSync('userInfo') || {};
            userInfo.mobile = res.data.mobile;
            wx.setStorageSync('userInfo', userInfo);
            getApp().globalData.userInfo = userInfo;
            resolve(res.data);
          } else {
            reject(new Error('获取手机号失败'));
          }
        },
        fail: reject
      });
    });
  },

  // 静默登录
  silentLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 发送 code 到后台换取 token
            wx.request({
              url: `${config.BASE_URL}/auth/code2session`,
              method: 'POST',
              data: {
                code: res.code,
                loginType:"wechat",
              },
              success: (res) => {
                if (res.data.token) {
                  // 保存登录信息
                  wx.setStorageSync('token', res.data.token);
                  // 保存用户信息
                  wx.setStorageSync('userInfo', res.data.userInfo);
                  
                  // 更新全局数据
                  getApp().globalData.userInfo = res.data.userInfo;
                  
                  // 检查是否需要手机号授权
                  if (!res.data.userInfo || !res.data.userInfo.mobile) {
                    this.showPhoneAuth();
                  }
                  resolve(res.data);
                } else {
                  reject(new Error(res.data.msg || '登录失败'));
                }
              },
              fail: (err) => {
                reject(err);
              }
            });
          } else {
            reject(new Error('获取用户登录态失败'));
          }
        },
        fail: (err) => {
          reject(err);
        }
      });
    });
  }
};

export default auth; 