const wxCharts = require('../../utils/wxcharts.js')
import storage from '../../utils/storage'
import auth from '../../utils/auth'

let chart = null

Page({
  data: {
    startDate: '',
    endDate: '',
    players: [],
    selectedPlayers: [], // 存储选中的玩家
    selectedPlayersText: '选择玩家', // 添加一个用于显示的文本
    totalProfit: 0,
    maxProfit: 0,
    maxLoss: 0
  },

  onLoad() {
    // 检查登录状态
    auth.checkLogin().then(() => {
      this.loadPlayers()
      // 默认显示最近一周的数据
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 7)
      
      this.setData({
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      })
    }).catch(err => {
      console.error('登录失败:', err);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    });
  },

  onReady() {
    // 等待页面和组件完全加载
    wx.nextTick(() => {
      try {
        this.loadPlayers()
      } catch (error) {
        console.error('Failed to load players:', error)
      }
    })
  },

  // 加载所有玩家
  loadPlayers() {
    const rooms = storage.getRooms()
    const playerMap = new Map()
    
    console.log('Loaded rooms:', rooms) // 调试用
    
    // 从所有房间收集玩家信息
    rooms.forEach(room => {
      room.players.forEach(player => {
        console.log('Processing player:', player.name, 'in room:', room.name) // 调试用
        if (!playerMap.has(player.name)) {
          playerMap.set(player.name, {
            name: player.name,
            id: player.id,
            roomRecords: [], // 存储每个房间的记录
            totalAmount: 0 // 初始化总盈亏
          })
        }
      })
    })

    // 然后为每个玩家添加房间记录
    rooms.forEach(room => {
      room.players.forEach(player => {
        const existingPlayer = playerMap.get(player.name)
        if (existingPlayer) {
          // 标准化日期格式
          const createTime = this.standardizeDate(room.createTime)
          
          // 添加房间记录
          if (player.totalAmount !== undefined) {
            playerMap.get(player.name).roomRecords.push({
              roomId: room.id,
              roomName: room.name,
              createTime: createTime,
              amount: player.totalAmount // 从房间玩家数据中获取盈亏
            })
          }
        }
      })
    })

    const players = Array.from(playerMap.values())

    // 处理每个玩家的数据
    players.forEach(player => {
      // 按创建时间排序房间记录
      player.roomRecords.sort((a, b) => new Date(a.createTime) - new Date(b.createTime))
      
      // 计算累计盈亏
      let accumulator = 0
      console.log('Calculating accumulated amount for:', player.name) // 调试用
      player.roomRecords = player.roomRecords.map(record => {
        accumulator += record.amount
        console.log('Room:', record.roomName, 'Amount:', record.amount, 'Accumulated:', accumulator) // 调试用
        return {
          ...record,
          accumulatedAmount: accumulator
        }
      })
      
      // 设置玩家的总盈亏为最后一局的累计值
      player.totalAmount = accumulator
      // 设置玩家参与的房间数量
      player.roomCount = player.roomRecords.length
    })

    // 按总盈亏排序
    players.sort((a, b) => b.totalAmount - a.totalAmount)
    console.log('Processed players:', players) // 调试用

    this.setData({
      players
    }, () => {
      if (this.data.players.length > 0) {
        const firstPlayer = this.data.players[0]
        this.setData({
          selectedPlayers: [firstPlayer],
          selectedPlayersText: firstPlayer.name
        }, () => {
          this.updateChart()
        })
      }
    })
  },

  // 标准化日期格式
  standardizeDate(dateStr) {
    if (!dateStr) return ''
    
    // 处理类似 "2025/02/07 16:55" 的格式
    if (dateStr.includes('/')) {
      const [date] = dateStr.split(' ') // 只取日期部分
      const parts = date.split('/')
      if (parts.length === 3) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
      }
    }
    // 如果已经是标准格式，直接返回日期部分
    return dateStr.split('T')[0]
  },

  // 根据日期范围获取合适的日期间隔
  getDateInterval(startDate, endDate, screenWidth) {
    const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
    const maxLabels = Math.floor(screenWidth / 60) // 假设每个标签至少需要60px宽度
    
    if (days <= maxLabels) return 1 // 如果天数少于最大标签数，每天显示
    
    const intervals = [
      { days: 2, label: '2天' },
      { days: 7, label: '周' },
      { days: 14, label: '双周' },
      { days: 30, label: '月' },
      { days: 90, label: '季' },
      { days: 180, label: '半年' },
      { days: 365, label: '年' }
    ]
    
    for (let interval of intervals) {
      if (days / interval.days <= maxLabels) {
        return interval.days
      }
    }
    
    return Math.ceil(days / maxLabels)
  },

  // 根据间隔获取显示的日期
  getDisplayDates(dates, interval) {
    if (interval === 1) return dates
    
    return dates.filter((_, index) => index % interval === 0)
  },

  // 日期选择
  onStartDateChange(e) {
    this.setData({ startDate: e.detail.value })
    this.updateChart()
  },

  onEndDateChange(e) {
    this.setData({ endDate: e.detail.value })
    this.updateChart()
  },

  // 玩家选择
  onPlayerChange(e) {
    const index = e.detail.value
    const selectedPlayer = this.data.players[index]
    this.setData({
      selectedPlayers: [selectedPlayer],
      selectedPlayersText: selectedPlayer.name
    }, () => {
      this.updateChart()
    })
  },

  // 更新图表
  updateChart() {
    const { selectedPlayers, startDate, endDate } = this.data
    if (!selectedPlayers.length) return

    console.log('Drawing chart with:', { startDate, endDate, selectedPlayers })

    // 获取 canvas 实例
    const query = wx.createSelectorQuery()
    query.select('#profitChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        try {
          if (!res[0]) {
            console.error('Canvas not found')
            return
          }

          const canvas = res[0].node
          const ctx = canvas.getContext('2d')
          
          // 设置 canvas 大小
          const dpr = wx.getWindowInfo().pixelRatio
          canvas.width = res[0].width * dpr
          canvas.height = res[0].height * dpr
          ctx.scale(dpr, dpr)

          // 检查画布尺寸
          console.log('Canvas size:', { width: res[0].width, height: res[0].height, dpr })

          // 获取所有时间点
          const allDates = new Set()
          selectedPlayers.forEach(player => {
            console.log('Processing player records:', player.roomRecords)
            player.roomRecords.forEach(record => {
              const date = record.createTime.split('T')[0]
              if (date >= startDate && date <= endDate) {
                allDates.add(date)
              }
            })
          })

          // 转换为数组并排序
          const dates = Array.from(allDates).sort()
          console.log('Sorted dates:', dates)

          // 如果没有日期数据，添加默认范围
          if (dates.length === 0) {
            const start = new Date(startDate)
            const end = new Date(endDate)
            const currentDate = new Date(start)
            while (currentDate <= end) {
              dates.push(currentDate.toISOString().split('T')[0])
              currentDate.setDate(currentDate.getDate() + 1)
            }
          }

          // 计算日期间隔
          const dateInterval = this.getDateInterval(startDate, endDate, res[0].width)
          console.log('Date interval:', dateInterval)

          // 准备每个玩家的数据
          const seriesData = selectedPlayers.map(player => {
            const profitData = new Array(dates.length).fill(null)
            
            console.log('Processing dates for player:', player.name) // 调试用
            dates.forEach((date, index) => {
              const dayRecords = player.roomRecords.filter(r => {
                const recordDate = this.standardizeDate(r.createTime)
                // 调试日期比较
                const isMatch = recordDate === date
                const isInRange = recordDate >= startDate && recordDate <= endDate
                console.log('Date comparison:', {
                  recordDate,
                  date,
                  startDate,
                  endDate,
                  isMatch,
                  isInRange
                })
                return isMatch && isInRange
              })
              console.log('Found records for date:', date, dayRecords) // 调试用

              if (dayRecords.length > 0) {
                // 使用最后一条记录的累计值
                profitData[index] = dayRecords[dayRecords.length - 1].accumulatedAmount
                console.log('Setting profit data:', index, profitData[index]) // 调试用
              }
            })

            // 移除空值，只保留有数据的点
            const validData = []
            const validDates = []
            dates.forEach((date, index) => {
              if (profitData[index] !== null) {
                validDates.push(date)
                validData.push(profitData[index])
              }
            })

            console.log(`Profit data for ${player.name}:`, validData)
            return {
              name: player.name,
              data: validData,
              dates: validDates
            }
          })

          // 计算所有玩家的最大最小值
          let maxProfit = -Infinity
          let minLoss = Infinity
          seriesData.forEach(series => {
            series.data.forEach(profit => {
              if (profit !== null) {
                maxProfit = Math.max(maxProfit, profit)
                minLoss = Math.min(minLoss, profit)
              }
            })
          })

          // 确保有有效的范围
          if (maxProfit === -Infinity) maxProfit = 100
          if (minLoss === Infinity) minLoss = -100

          // 确保Y轴有足够的边距
          const yAxisRange = maxProfit - minLoss
          const yAxisPadding = Math.max(yAxisRange * 0.1, 100) // 至少100的边距
          const yMin = Math.floor((minLoss - yAxisPadding) / 100) * 100
          const yMax = Math.ceil((maxProfit + yAxisPadding) / 100) * 100

          // 获取显示的日期
          const displayDates = this.getDisplayDates(dates, dateInterval)
          console.log('Display dates:', displayDates)

          this.setData({
            totalProfit: selectedPlayers[0].roomRecords[selectedPlayers[0].roomRecords.length - 1]?.accumulatedAmount || 0,
            maxProfit,
            maxLoss: minLoss
          })

          // 创建图表
          chart = new wxCharts({
            context: ctx,
            type: 'line',
            categories: seriesData[0].dates.map(d => d.substring(5)), // 只显示月-日
            series: seriesData.map(series => ({
              name: series.name,
              data: series.data,
              format: (val) => val >= 0 ? `+${val.toFixed(0)}` : val.toFixed(0)
            })),
            yAxis: {
              title: '盈亏金额',
              format: (val) => val.toFixed(0),
              min: yMin,
              max: yMax,
              gridColor: '#cccccc',
              fontColor: '#666666',
              titleFontColor: '#666666'
            },
            width: res[0].width,
            height: res[0].height,
            enableScroll: true, // 启用滚动
            xAxis: {
              disableGrid: false,
              gridColor: '#cccccc',
              fontColor: '#666666'
            },
            dataLabel: false,
            dataPointShape: true,
            legend: true,
            animation: true,
            background: '#ffffff',
            pixelRatio: dpr,
            tooltip: {
              show: true,
              formatter: (item, category) => {
                const playerData = seriesData.find(s => s.name === item.name)
                const date = playerData.dates[playerData.data.indexOf(item.data)]
                const player = selectedPlayers.find(p => p.name === item.name)
                const dayRecords = player.roomRecords.filter(r => 
                  this.standardizeDate(r.createTime) === date
                )
                // 获取房间名称列表
                const roomNames = dayRecords.map(r => r.roomName).join(', ')
                
                return `${date}\n` +
                  `玩家: ${item.name}\n` +
                  `房间: ${roomNames || '无'}\n` +
                  `房间盈亏: ${dayRecords[dayRecords.length - 1].amount >= 0 ? '+' : ''}${dayRecords[dayRecords.length - 1].amount.toFixed(0)}\n` +
                  `累计盈亏: ${item.data >= 0 ? '+' : ''}${item.data.toFixed(0)}`
              },
              background: '#000000',
              opacity: 0.7,
              fontColor: '#ffffff'
            },
            extra: {
              lineStyle: 'curve',
              line: {
                width: 2
              }
            }
          })
          console.log('Chart created:', chart)
        } catch (error) {
          console.error('Failed to update chart:', error)
        }
      })
  },

  onUnload() {
    // 页面卸载时清理图表实例
    if (chart) {
      chart = null
    }
  },

  onChartTouch(e) {
    console.log('Chart touch:', e);
    if (chart) {
      chart.touchHandler(e);
    }
  },

  onChartTouchEnd(e) {
    if (chart) {
      // 清除 tooltip
      const query = wx.createSelectorQuery()
      query.select('#profitChart')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (res[0]) {
            const canvas = res[0].node
            const ctx = canvas.getContext('2d')
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            this.updateChart();
          }
        });
    }
  }
})