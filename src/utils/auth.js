// React 版认证工具：沿用原 H5 逻辑
const auth = {
  login(username, password) {
    return new Promise((resolve, reject) => {
      const trimmedUsername = (username || '').trim();
      if (!trimmedUsername) {
        reject(new Error('请输入账号'));
        return;
      }

      const userInfo = {
        username: trimmedUsername,
        loginTime: new Date().toISOString(),
      };

      localStorage.setItem('currentUser', trimmedUsername);
      localStorage.setItem('userInfo', JSON.stringify(userInfo));

      if (!localStorage.getItem(`rooms_${trimmedUsername}`)) {
        localStorage.setItem(`rooms_${trimmedUsername}`, JSON.stringify([]));
      }

      resolve(userInfo);
    });
  },

  checkLogin() {
    return localStorage.getItem('currentUser') !== null;
  },

  getCurrentUser() {
    return localStorage.getItem('currentUser');
  },

  getUserInfo() {
    const userInfo = localStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
  },

  logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userInfo');
  },
};

export default auth;


