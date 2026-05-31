// 判断是否为开发环境
const isDev = () => {
  // 微信开发者工具中可以通过 miniProgram.envVersion 判断环境
  const accountInfo = wx.getAccountInfoSync();
  const env = accountInfo.miniProgram.envVersion;
  return env === 'develop' || env === 'trial';
};

const config = {
  // 根据环境返回对应的接口域名
  get BASE_URL() {
    return isDev() 
      ? 'http://127.0.0.1:9190'  // 测试环境
      : 'https://poker.todreamer.com';      // 生产环境
  }
};

export default config; 