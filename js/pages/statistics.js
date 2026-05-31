// 统计页面逻辑
pages.statistics = {
  init() {
    this.loadPlayers();
    this.initFilters();
  },

  // 加载玩家数据
  loadPlayers() {
    const rooms = storage.getRooms();
    const playerMap = new Map();

    rooms.forEach(room => {
      room.players.forEach(player => {
        if (!playerMap.has(player.name)) {
          playerMap.set(player.name, {
            name: player.name,
            id: player.id,
            roomRecords: []
          });
        }
        playerMap.get(player.name).roomRecords.push({
          roomId: room.id,
          roomName: room.name,
          createTime: room.createTime,
          amount: player.totalAmount || 0
        });
      });
    });

    const players = Array.from(playerMap.values());
    players.forEach(player => {
      player.roomRecords.sort((a, b) => new Date(a.createTime) - new Date(b.createTime));
      let accumulator = 0;
      player.roomRecords = player.roomRecords.map(record => {
        accumulator += record.amount;
        return {
          ...record,
          accumulatedAmount: accumulator
        };
      });
      player.totalAmount = accumulator;
    });

    players.sort((a, b) => b.totalAmount - a.totalAmount);
    this.players = players;
    this.renderContent();
  },

  // 渲染内容
  renderContent() {
    const content = document.getElementById('statistics-content');
    content.innerHTML = `
      <div class="filter-section">
        <div class="filter-item">
          <label>时间范围</label>
          <input type="date" id="start-date">
          <span>至</span>
          <input type="date" id="end-date">
        </div>
        <div class="filter-item">
          <label>选择玩家</label>
          <select id="player-select">
            <option value="">全部玩家</option>
            ${this.players.map(p => `<option value="${p.name}">${p.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="chart-section">
        <canvas id="profit-chart"></canvas>
      </div>
      <div class="stats-section" id="stats-section"></div>
    `;

    // 设置默认日期范围（最近一周）
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 7);
    document.getElementById('start-date').value = start.toISOString().split('T')[0];
    document.getElementById('end-date').value = end.toISOString().split('T')[0];

    this.initFilters();
  },

  // 初始化筛选器
  initFilters() {
    const startDate = document.getElementById('start-date');
    const endDate = document.getElementById('end-date');
    const playerSelect = document.getElementById('player-select');

    const updateChart = () => {
      this.updateChart();
    };

    startDate.addEventListener('change', updateChart);
    endDate.addEventListener('change', updateChart);
    playerSelect.addEventListener('change', updateChart);

    this.updateChart();
  },

  // 更新图表
  updateChart() {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    const selectedPlayerName = document.getElementById('player-select').value;

    if (!selectedPlayerName) {
      document.getElementById('stats-section').innerHTML = '<p>请选择玩家</p>';
      return;
    }

    const player = this.players.find(p => p.name === selectedPlayerName);
    if (!player) return;

    const dates = [];
    const profits = [];

    player.roomRecords.forEach(record => {
      const date = record.createTime.split('T')[0];
      if (date >= startDate && date <= endDate) {
        dates.push(date);
        profits.push(record.accumulatedAmount);
      }
    });

    // 简单的图表绘制
    this.drawChart(dates, profits, player.name);

    // 更新统计信息
    const totalProfit = profits.length > 0 ? profits[profits.length - 1] : 0;
    const maxProfit = Math.max(...profits, 0);
    const maxLoss = Math.min(...profits, 0);

    document.getElementById('stats-section').innerHTML = `
      <div class="stat-item">
        <span class="label">总盈亏</span>
        <span class="value ${totalProfit >= 0 ? 'profit' : 'loss'}">
          ${totalProfit >= 0 ? '+' : ''}${totalProfit.toFixed(0)}
        </span>
      </div>
      <div class="stat-item">
        <span class="label">最大盈利</span>
        <span class="value profit">+${maxProfit.toFixed(0)}</span>
      </div>
      <div class="stat-item">
        <span class="label">最大亏损</span>
        <span class="value loss">${maxLoss.toFixed(0)}</span>
      </div>
    `;
  },

  // 绘制图表
  drawChart(dates, profits, playerName) {
    const canvas = document.getElementById('profit-chart');
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 300;

    ctx.clearRect(0, 0, width, height);

    if (dates.length === 0) {
      ctx.fillStyle = '#999';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据', width / 2, height / 2);
      return;
    }

    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const maxProfit = Math.max(...profits);
    const minProfit = Math.min(...profits);
    const range = maxProfit - minProfit || 1;

    // 绘制坐标轴
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // 绘制折线
    ctx.strokeStyle = '#4171ff';
    ctx.lineWidth = 2;
    ctx.beginPath();

    dates.forEach((date, index) => {
      const x = padding + (index / (dates.length - 1)) * chartWidth;
      const y = height - padding - ((profits[index] - minProfit) / range) * chartHeight;
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    // 绘制数据点
    ctx.fillStyle = '#4171ff';
    dates.forEach((date, index) => {
      const x = padding + (index / (dates.length - 1)) * chartWidth;
      const y = height - padding - ((profits[index] - minProfit) / range) * chartHeight;
      
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
};


