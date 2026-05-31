import auth from '../../utils/auth'

Page({
  data: {
    loading: false
  },

  // 获取手机号
  getPhoneNumber(e) {
    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      wx.showToast({
        title: '授权失败',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    // 直接使用回调中的 code
    auth.updatePhoneNumber({
      code: e.detail.code  // 新版本直接使用回调的 code
    })
    .then(() => {
      wx.showToast({
        title: '授权成功',
        icon: 'success'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }).catch(err => {
      wx.showToast({
        title: err.message || '授权失败',
        icon: 'none'
      });
    }).finally(() => {
      this.setData({ loading: false });
    });
  }
}); 