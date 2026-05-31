// 首页逻辑
pages.index = {
  init() {
    this.loadRooms();
    this.initCreateRoom();
  },

  // 加载房间列表
  loadRooms() {
    const rooms = storage.getRooms();
    const roomList = document.getElementById('room-list');
    roomList.innerHTML = '';

    if (rooms.length === 0) {
      roomList.innerHTML = '<div class="empty-state">暂无房间，点击创建房间开始</div>';
      return;
    }

    rooms.forEach(room => {
      const roomItem = document.createElement('div');
      roomItem.className = 'room-item';
      roomItem.innerHTML = `
        <div class="room-info">
          <h3>${room.name}</h3>
          <p class="room-meta">
            <span>每手码量: ${room.chipAmount}</span>
            <span>${room.players.length}名玩家</span>
            <span>${room.records.length}局记录</span>
          </p>
          <p class="room-time">${this.formatTime(room.createTime)}</p>
        </div>
      `;
      roomItem.addEventListener('click', () => {
        app.showPage('room-page');
        pages.room.init(room.id);
      });
      roomList.appendChild(roomItem);
    });
  },

  // 初始化创建房间
  initCreateRoom() {
    const createBtn = document.getElementById('create-room-btn');
    const modal = document.getElementById('create-room-modal');
    const cancelBtn = document.getElementById('cancel-create-btn');
    const confirmBtn = document.getElementById('confirm-create-btn');
    const closeBtn = modal.querySelector('.modal-close');

    createBtn.addEventListener('click', () => {
      modal.style.display = 'block';
    });

    cancelBtn.addEventListener('click', () => {
      modal.style.display = 'none';
    });

    closeBtn.addEventListener('click', () => {
      modal.style.display = 'none';
    });

    confirmBtn.addEventListener('click', () => {
      const name = document.getElementById('room-name-input').value;
      const chipAmount = parseFloat(document.getElementById('chip-amount-input').value);

      if (!name || !chipAmount) {
        alert('请填写完整信息');
        return;
      }

      storage.addRoom({
        name: name,
        chipAmount: chipAmount
      });

      document.getElementById('room-name-input').value = '';
      document.getElementById('chip-amount-input').value = '';
      modal.style.display = 'none';
      this.loadRooms();
    });
  },

  // 格式化时间
  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
};


