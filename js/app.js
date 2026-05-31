// 应用主入口
const app = {
  currentPage: 'login-page',
  
  init() {
    // 检查登录状态
    if (auth.checkLogin()) {
      this.showPage('index-page');
      pages.index.init();
    } else {
      this.showPage('login-page');
      this.initLogin();
    }
    
    // 初始化路由
    this.initRouter();
    
    // 初始化底部导航
    this.initTabBar();
  },

  // 初始化登录
  initLogin() {
    const loginForm = document.getElementById('login-form');
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('username').value;
      const password = document.getElementById('password').value;
      const errorDiv = document.getElementById('login-error');
      
      auth.login(username, password)
        .then(() => {
          errorDiv.textContent = '';
          this.showPage('index-page');
          pages.index.init();
        })
        .catch(err => {
          errorDiv.textContent = err.message;
        });
    });
  },

  // 显示页面
  showPage(pageId) {
    // 隐藏所有页面
    document.querySelectorAll('.page').forEach(page => {
      page.classList.remove('active');
    });
    
    // 显示目标页面
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
      targetPage.classList.add('active');
      this.currentPage = pageId;
    }
  },

  // 初始化路由
  initRouter() {
    // 返回按钮
    const backBtn = document.getElementById('back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.showPage('index-page');
        pages.index.init();
      });
    }
  },

  // 初始化底部导航
  initTabBar() {
    const tabItems = document.querySelectorAll('.tab-item');
    tabItems.forEach(item => {
      item.addEventListener('click', () => {
        const pageId = item.getAttribute('data-page');
        if (pageId) {
          // 更新导航状态
          tabItems.forEach(tab => tab.classList.remove('active'));
          item.classList.add('active');
          
          // 显示对应页面
          this.showPage(pageId);
          
          // 初始化对应页面
          if (pageId === 'index-page') {
            pages.index.init();
          } else if (pageId === 'statistics-page') {
            pages.statistics.init();
          }
        }
      });
    });
  }
};

// 页面对象
const pages = {
  index: null,
  room: null,
  statistics: null
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});


