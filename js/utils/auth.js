// 认证工具类
const auth = {
  // 登录
  login(username, password) {
    return new Promise((resolve, reject) => {
      // H5 版：不再做固定密码校验，只要填了账号就认为登录成功
      const trimmedUsername = (username || '').trim();
      if (!trimmedUsername) {
        reject(new Error('请输入账号'));
        return;
      }

      const userInfo = {
        username: trimmedUsername,
        loginTime: new Date().toISOString()
      };
      
      // 保存当前登录用户
      localStorage.setItem('currentUser', trimmedUsername);
      localStorage.setItem('userInfo', JSON.stringify(userInfo));
      
      // 初始化该用户的数据存储
      if (!localStorage.getItem(`rooms_${trimmedUsername}`)) {
        localStorage.setItem(`rooms_${trimmedUsername}`, JSON.stringify([]));
      }
      
      resolve(userInfo);
    });
  },

  // 检查登录状态
  checkLogin() {
    const currentUser = localStorage.getItem('currentUser');
    return currentUser !== null;
  },

  // 获取当前用户
  getCurrentUser() {
    return localStorage.getItem('currentUser');
  },

  // 获取用户信息
  getUserInfo() {
    const userInfo = localStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
  },

  // 退出登录
  logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userInfo');
    window.location.reload();
  }
};


