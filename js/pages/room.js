// 房间详情页逻辑
pages.room = {
  roomId: null,
  room: null,

  init(roomId) {
    this.roomId = roomId;
    this.loadRoom();
    this.initEvents();
  },

  // 加载房间信息
  loadRoom() {
    const rooms = storage.getRooms();
    this.room = rooms.find(r => r.id === parseInt(this.roomId));
    
    if (!this.room) {
      alert('房间不存在');
      app.showPage('index-page');
      return;
    }

    this.renderRoom();
    this.calculateStatistics();
  },

  // 渲染房间
  renderRoom() {
    const content = document.getElementById('room-content');
    const title = document.getElementById('room-title');
    title.textContent = this.room.name;

    content.innerHTML = `
      <div class="top-section">
        <div class="room-banner">
          <img src="images/dp.jpeg" alt="房间图片" class="banner-image">
        </div>
        <div class="room-info">
          <div class="chip-info">
            <label class="label">每手码量 <span class="edit-hint">(点击编辑)</span></label>
            <div class="amount-input-box">
              <input type="number" class="amount-input" id="chip-amount" value="${this.room.chipAmount}">
              <button class="add-btn" id="add-player-btn">新人上桌</button>
            </div>
            <p class="tip-text">点击昵称和码量可进行修改，牌局结束后输入每人剩余码量将自动计算盈亏。</p>
          </div>
        </div>
      </div>

      <div class="player-table">
        <div class="table-header">
          <span class="col-nickname">昵称</span>
          <span class="col-chips">手数</span>
          <span class="col-amount">码量</span>
          <span class="col-profit">盈亏</span>
          <span class="col-action">操作</span>
        </div>
        <div id="player-list"></div>
      </div>

      <div class="statistics" id="statistics"></div>

      <div class="clear-all-data">
        <p class="clear-tip">数据自动保存本地，重启浏览器不会丢失</p>
        <button class="clear-btn" id="clear-all-btn">清除数据</button>
      </div>
    `;

    this.renderPlayers();
    this.initRoomEvents();
  },

  // 渲染玩家列表
  renderPlayers() {
    const playerList = document.getElementById('player-list');
    playerList.innerHTML = '';

    this.room.players.forEach(player => {
      const playerItem = document.createElement('div');
      playerItem.className = 'player-item';
      playerItem.innerHTML = `
        <input type="text" class="col-nickname nickname-input" value="${player.name}" data-id="${player.id}">
        <div class="col-chips">
          <span class="minus" data-id="${player.id}" data-action="minus">-</span>
          <span class="chips-value">${player.chips}</span>
          <span class="plus" data-id="${player.id}" data-action="plus">+</span>
        </div>
        <input type="number" class="col-amount amount-input" value="${player.currentAmount}" data-id="${player.id}">
        <span class="col-profit ${player.totalAmount >= 0 ? 'profit' : 'loss'}">
          ${player.totalAmount >= 0 ? '+' : ''}${player.totalAmount}
        </span>
        <span class="col-action">
          <button class="delete-btn" data-id="${player.id}">清除</button>
        </span>
      `;
      playerList.appendChild(playerItem);
    });

    this.initPlayerEvents();
  },

  // 初始化房间事件
  initRoomEvents() {
    // 修改码量
    const chipAmountInput = document.getElementById('chip-amount');
    chipAmountInput.addEventListener('blur', () => {
      const newAmount = parseFloat(chipAmountInput.value);
      if (newAmount > 0) {
        this.room.chipAmount = newAmount;
        this.room.players.forEach(player => {
          player.currentAmount = player.chips * newAmount;
          this.calculatePlayerProfit(player);
        });
        storage.updateRoom(this.roomId, this.room);
        this.renderPlayers();
        this.calculateStatistics();
      }
    });

    // 添加玩家
    document.getElementById('add-player-btn').addEventListener('click', () => {
      this.showAddPlayerModal();
    });

    // 清除所有数据
    document.getElementById('clear-all-btn').addEventListener('click', () => {
      if (confirm('确定要清除所有数据吗？')) {
        this.room.players = [];
        this.room.records = [];
        storage.updateRoom(this.roomId, this.room);
        this.renderPlayers();
        this.calculateStatistics();
      }
    });
  },

  // 初始化玩家事件
  initPlayerEvents() {
    // 修改昵称
    document.querySelectorAll('.nickname-input').forEach(input => {
      input.addEventListener('blur', (e) => {
        const playerId = parseInt(e.target.getAttribute('data-id'));
        const newName = e.target.value.trim();
        if (newName) {
          const player = this.room.players.find(p => p.id === playerId);
          if (player) {
            player.name = newName;
            storage.updateRoom(this.roomId, this.room);
          }
        }
      });
    });

    // 调整手数
    document.querySelectorAll('.minus, .plus').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const playerId = parseInt(e.target.getAttribute('data-id'));
        const action = e.target.getAttribute('data-action');
        const player = this.room.players.find(p => p.id === playerId);
        
        if (player) {
          if (action === 'minus' && player.chips > 0) {
            player.chips--;
          } else if (action === 'plus') {
            player.chips++;
          }
          player.currentAmount = player.chips * this.room.chipAmount;
          this.calculatePlayerProfit(player);
          storage.updateRoom(this.roomId, this.room);
          this.renderPlayers();
          this.calculateStatistics();
        }
      });
    });

    // 修改码量
    document.querySelectorAll('.amount-input').forEach(input => {
      input.addEventListener('blur', (e) => {
        const playerId = parseInt(e.target.getAttribute('data-id'));
        const newAmount = parseFloat(e.target.value) || 0;
        const player = this.room.players.find(p => p.id === playerId);
        
        if (player) {
          player.currentAmount = newAmount;
          this.calculatePlayerProfit(player);
          storage.updateRoom(this.roomId, this.room);
          this.renderPlayers();
          this.calculateStatistics();
        }
      });
    });

    // 删除玩家
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const playerId = parseInt(e.target.getAttribute('data-id'));
        if (confirm('确定要删除该玩家吗？')) {
          this.room.players = this.room.players.filter(p => p.id !== playerId);
          this.room.records = this.room.records.filter(record => 
            !record.details.some(detail => detail.playerId === playerId)
          );
          storage.updateRoom(this.roomId, this.room);
          this.renderPlayers();
          this.calculateStatistics();
        }
      });
    });
  },

  // 计算玩家盈亏
  calculatePlayerProfit(player) {
    const buyInAmount = player.chips * this.room.chipAmount;
    player.totalAmount = player.currentAmount - buyInAmount;
  },

  // 计算统计数据
  calculateStatistics() {
    let totalWin = 0;
    let totalLoss = 0;

    this.room.players.forEach(player => {
      if (player.totalAmount > 0) {
        totalWin += player.totalAmount;
      } else {
        totalLoss += Math.abs(player.totalAmount);
      }
    });

    const difference = totalWin - totalLoss;
    const status = Math.abs(difference) < 0.01 ? '账平' : '账不平';

    const statsDiv = document.getElementById('statistics');
    statsDiv.innerHTML = `
      <div class="stat-item">
        <span class="label">总水上</span>
        <span class="value">${totalWin.toFixed(0)}</span>
      </div>
      <div class="stat-item">
        <span class="label">总水下</span>
        <span class="value">${totalLoss.toFixed(0)}</span>
      </div>
      <div class="stat-item">
        <span class="label">水上-水下</span>
        <span class="value">${difference.toFixed(0)}</span>
      </div>
      <div class="stat-item">
        <span class="label">${status}</span>
        <span class="value ${status === '账不平' ? 'error' : ''}">${status}</span>
      </div>
    `;
  },

  // 显示添加玩家弹窗
  showAddPlayerModal() {
    const name = prompt('请输入玩家昵称:');
    if (!name || !name.trim()) {
      return;
    }

    const chipsStr = prompt('请输入带入手数:', '1');
    const chips = parseInt(chipsStr) || 1;

    storage.addPlayer(this.roomId, {
      name: name.trim(),
      chips: chips
    });

    this.loadRoom();
  },

  // 初始化事件
  initEvents() {
    // 可以在这里添加其他事件监听
  }
};


