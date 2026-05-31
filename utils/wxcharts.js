/*
 * charts for WeChat small app v1.0
 *
 * https://github.com/xiaolin3303/wx-charts
 * 2016-11-28
 *
 * Designed and built with all the love of Web
 */

'use strict';

var config = {
    yAxisWidth: 50,
    yAxisSplit: 5,
    xAxisHeight: 30,
    xAxisLineHeight: 15,
    legendHeight: 15,
    yAxisTitleWidth: 15,
    padding: 20,
    columePadding: 3,
    fontSize: 12,
    dataPointShape: ['diamond', 'circle', 'triangle', 'rect'],
    colors: ['#4171ff', '#f7a35c', '#434348', '#90ed7d', '#f15c80', '#8085e9'],
    pieChartLinePadding: 25,
    pieChartTextPadding: 15,
    xAxisTextPadding: 3,
    titleColor: '#333333',
    titleFontSize: 20,
    subtitleColor: '#999999',
    subtitleFontSize: 15,
    toolTipPadding: 3,
    toolTipBackground: '#000000',
    toolTipOpacity: 0.7,
    toolTipLineHeight: 14,
    radarGridCount: 3,
    radarLabelTextMargin: 15
};

// 生成随机id
function generateUUID() {
    var d = new Date().getTime();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = (d + Math.random() * 16) % 16 | 0;
        d = Math.floor(d / 16);
        return (c == 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
}

function drawCharts(type, opts, config, context) {
    var series = opts.series;
    var categories = opts.categories;
    series = fillSeriesColor(series, config);

    var { yAxisWidth, xAxisHeight, legendHeight, legendMarginTop } = calYAxisData(series, opts, config);
    config.yAxisWidth = yAxisWidth;
    config.xAxisHeight = xAxisHeight;
    config.legendHeight = legendHeight;
    config.legendMarginTop = legendMarginTop;
    var dataCount = opts.series[0].data.length;

    var width = opts.width - 2 * config.padding - config.yAxisWidth;
    var height = opts.height - 2 * config.padding - config.xAxisHeight - config.legendHeight;

    // 绘制图表
    context.beginPath();
    context.fillStyle = opts.background || '#ffffff';
    context.fillRect(0, 0, opts.width, opts.height);
    context.closePath();

    if (type === 'line') {
        var points = getDataPoints(series, opts, config);
        drawLineDataPoints(points, series, opts, config, context);
        drawLegend(opts.series, opts, config, context);
        drawYAxis(series, opts, config, context);
        drawXAxis(categories, opts, config, context);
    }
}

function fillSeriesColor(series, config) {
    var index = 0;
    return series.map(function (item) {
        if (!item.color) {
            item.color = config.colors[index];
            index = (index + 1) % config.colors.length;
        }
        return item;
    });
}

function getDataPoints(series, opts, config) {
    var points = [];
    var { xAxisPoints, eachSpacing } = getXAxisPoints(opts.categories, opts, config);
    var minRange = calculateYAxisRange(series, opts, config).minRange;
    var range = calculateYAxisRange(series, opts, config).range;

    series.forEach(function (item, seriesIndex) {
        var data = item.data;
        var format = item.format || function (val) {
            return val.toFixed(2);
        };

        data.forEach(function (item, index) {
            if (item === null) {
                points.push(null);
            } else {
                if (range === 0) range = 1; // 防止除以0
                var point = {
                    x: xAxisPoints[index],
                    y: opts.height - config.padding - config.xAxisHeight - config.legendHeight - (item - minRange) / range * (opts.height - config.padding - config.xAxisHeight - config.legendHeight)
                };
                point.value = item;
                point.format = format;
                points.push(point);
            }
        });
    });

    return points;
}

// 处理触摸事件
function handleTouch(opts, config, context, e) {
    const touch = e.touches[0];
    const x = touch.x;
    const y = touch.y;
    
    const startX = config.padding + config.yAxisWidth;
    const endX = opts.width - config.padding;
    const chartHeight = opts.height - config.padding - config.xAxisHeight - config.legendHeight;
    
    // 计算X轴上最近的点
    const pointSpacing = (endX - startX) / (opts.categories.length - 1);
    const touchXIndex = Math.round((x - startX) / pointSpacing);
    
    let minDistance = Infinity;
    let nearestPoint = null;
    
    if (touchXIndex >= 0 && touchXIndex < opts.categories.length) {
        const xPos = startX + touchXIndex * pointSpacing;
        
        // 查找该X坐标上的所有点中最近的一个
        opts.series.forEach((item, seriesIndex) => {
            const val = item.data[touchXIndex];
            if (val !== null) {
                const yPos = chartHeight - ((val - opts.yAxis.min) * chartHeight / (opts.yAxis.max - opts.yAxis.min)) + config.padding;
                
                // 只计算Y轴方向的距离
                const distance = Math.abs(y - yPos);
                console.log('Point check:', {
                    x, y, xPos, yPos, distance,
                    value: val,
                    name: item.name,
                    index: touchXIndex
                });
                
                // 更新最近的点
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestPoint = { 
                        x: xPos, 
                        y: yPos, 
                        value: val, 
                        seriesIndex,
                        index: touchXIndex
                    };
                }
            }
        });
    }

    console.log('Touch event:', {
        x, y,
        minDistance,
        nearestPoint,
        touchXIndex
    });

    // 只有当Y轴方向的距离在合理范围内时才显示tooltip
    const touchThreshold = 50;
    if (nearestPoint && minDistance < touchThreshold) {
        // 绘制 tooltip
        const tooltipText = opts.tooltip.formatter(
            { 
                name: opts.series[nearestPoint.seriesIndex].name, 
                data: opts.series[nearestPoint.seriesIndex].data[nearestPoint.index]
            },
            opts.categories[nearestPoint.index]
        );
        
        // 清除之前的 tooltip
        context.clearRect(0, 0, opts.width, opts.height);
        drawCharts('line', opts, config, context);
        
        // 绘制新的 tooltip
        drawTooltip(context, tooltipText, nearestPoint, opts, config);
    } else {
        // 如果没有找到最近的点，清除画布重绘
        context.clearRect(0, 0, opts.width, opts.height);
        drawCharts('line', opts, config, context);
    }
}

// 绘制 tooltip
function drawTooltip(context, tooltipText, point, opts, config) {
    const lines = tooltipText.split('\n');
    const lineHeight = 20;
    const padding = 10;
    const maxWidth = Math.max(...lines.map(line => context.measureText(line).width));
    const tooltipWidth = maxWidth + padding * 2;
    const tooltipHeight = lines.length * lineHeight + padding * 2;
    
    let tooltipX = point.x + 10;
    let tooltipY = point.y - tooltipHeight - 10;
    
    // 确保 tooltip 不超出画布边界
    if (tooltipX + tooltipWidth > opts.width) {
        tooltipX = point.x - tooltipWidth - 10;
    }
    if (tooltipY < 0) {
        tooltipY = point.y + 10;
    }
    
    // 绘制 tooltip 背景
    context.beginPath();
    context.fillStyle = `rgba(0, 0, 0, ${opts.tooltip.opacity || 0.7})`;
    drawRoundRect(context, tooltipX, tooltipY, tooltipWidth, tooltipHeight, 4);
    context.fill();
    
    // 绘制 tooltip 文本
    context.fillStyle = opts.tooltip.fontColor || '#ffffff';
    context.font = '12px sans-serif';
    lines.forEach((line, i) => {
        context.fillText(
            line,
            tooltipX + padding,
            tooltipY + padding + (i + 1) * lineHeight - 5
        );
    });

    // 绘制数据点标记
    context.beginPath();
    context.fillStyle = opts.series[point.seriesIndex].color;
    context.arc(point.x, point.y, 4, 0, 2 * Math.PI);
    context.fill();
}

// 绘制圆角矩形
function drawRoundRect(context, x, y, width, height, radius) {
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.arcTo(x + width, y, x + width, y + radius, radius);
    context.lineTo(x + width, y + height - radius);
    context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    context.lineTo(x + radius, y + height);
    context.arcTo(x, y + height, x, y + height - radius, radius);
    context.lineTo(x, y + radius);
    context.arcTo(x, y, x + radius, y, radius);
}

function drawLineDataPoints(points, series, opts, config, context) {
    var startX = config.padding + config.yAxisWidth;
    var endX = opts.width - config.padding;

    series.forEach(function (item, seriesIndex) {
        var data = item.data;
        var format = item.format || function (val) {
            return val.toFixed(2);
        };

        // 过滤掉无效的点
        const validPoints = points.filter(point => point !== null);
        if (validPoints.length === 0) return;

        // 绘制折线
        context.beginPath();
        context.strokeStyle = item.color;
        context.lineWidth = opts.extra.line.width || 2;
        context.moveTo(validPoints[0].x, validPoints[0].y);

        validPoints.forEach(function (point, index) {
            if (index > 0) {
                context.lineTo(point.x, point.y);
            }
        });

        context.stroke();
        context.closePath();

        // 绘制数据点
        validPoints.forEach(function (point) {
            context.beginPath();
            context.fillStyle = item.color || config.colors[seriesIndex % config.colors.length];
            context.arc(point.x, point.y, 3, 0, 2 * Math.PI);
            context.closePath();
            context.fill();
        });
    });
}

// 计算Y轴相关数据
function calYAxisData(series, opts, config) {
    var legendHeight = config.legendHeight;
    var legendMarginTop = 5;
    var yAxisWidth = config.yAxisWidth;
    var xAxisHeight = config.xAxisHeight;

    return {
        legendHeight,
        legendMarginTop,
        yAxisWidth,
        xAxisHeight
    };
}

// 计算X轴坐标点
function getXAxisPoints(categories, opts, config) {
    var yAxisWidth = config.yAxisWidth;
    var spacingValid = opts.width - 2 * config.padding - yAxisWidth;
    var dataCount = categories.length;
    var eachSpacing = spacingValid / dataCount;

    var xAxisPoints = [];
    var startX = config.padding + yAxisWidth;
    var endX = opts.width - config.padding;

    categories.forEach(function(item, index) {
        xAxisPoints.push(startX + index * eachSpacing);
    });

    return {
        xAxisPoints,
        startX,
        endX,
        eachSpacing
    };
}

// 计算Y轴范围
function calculateYAxisRange(series, opts, config) {
    var data = [];
    series.forEach(function(item) {
        item.data.forEach(function(val) {
            if (val !== null && !isNaN(val)) {
                data.push(val);
            }
        });
    });

    // 如果没有数据，设置默认范围
    if (data.length === 0) {
        return {
            maxRange: 100,
            minRange: 0,
            range: 100
        };
    }

    var max = data[0];
    var min = data[0];
    data.forEach(function(val) {
        if (val > max) max = val;
        if (val < min) min = val;
    });

    if (opts.yAxis.min !== undefined && !isNaN(opts.yAxis.min)) {
        min = Math.min(opts.yAxis.min, min);
    }
    if (opts.yAxis.max !== undefined && !isNaN(opts.yAxis.max)) {
        max = Math.max(opts.yAxis.max, max);
    }

    var range = max - min;

    // 如果最大值等于最小值，扩展范围
    if (range === 0) {
        if (max === 0) {
            max = 100;
        }
        range = max;
        min = 0;
    }

    return {
        maxRange: max,
        minRange: min,
        range: range
    };
}

// 绘制图例
function drawLegend(series, opts, config, context) {
    if (!opts.legend) {
        return;
    }

    var padding = config.padding;
    var legendMarginTop = config.legendMarginTop;
    var legendHeight = config.legendHeight;
    var legendWidth = 0;
    var maxLength = 0;

    // 计算图例宽度
    series.forEach(function(item) {
        var itemWidth = 3 * padding + item.name.length * config.fontSize;
        legendWidth += itemWidth;
        maxLength = Math.max(maxLength, item.name.length);
    });

    var startX = (opts.width - legendWidth) / 2 + padding;
    var startY = opts.height - legendHeight - padding;

    series.forEach(function(item) {
        // 绘制图例标记
        context.beginPath();
        context.fillStyle = item.color;
        context.moveTo(startX, startY);
        context.rect(startX, startY, 15, 6);
        context.closePath();
        context.fill();

        // 绘制图例文字
        context.beginPath();
        context.font = config.fontSize + 'px sans-serif';
        context.fillStyle = '#333333';
        context.fillText(item.name, startX + 20, startY + 6);
        context.closePath();
        context.stroke();

        startX += 3 * padding + item.name.length * config.fontSize;
    });
}

// 绘制Y轴
function drawYAxis(series, opts, config, context) {
    var ranges = calculateYAxisRange(series, opts, config);
    var minRange = ranges.minRange;
    var maxRange = ranges.maxRange;
    var range = ranges.range;

    var yAxisSplit = opts.yAxis.split || config.yAxisSplit;
    var spacingValid = opts.height - 2 * config.padding - config.xAxisHeight - config.legendHeight;
    var eachSpacing = spacingValid / yAxisSplit;
    var startX = config.padding + config.yAxisWidth;
    var endX = opts.width - config.padding;
    var startY = config.padding;
    var endY = opts.height - config.padding - config.xAxisHeight - config.legendHeight;

    // 绘制Y轴轴线
    context.beginPath();
    context.strokeStyle = '#cccccc';
    context.lineWidth = 1;
    context.moveTo(startX, startY);
    context.lineTo(startX, endY);
    context.stroke();
    context.closePath();

    // 绘制Y轴刻度
    for (var i = 0; i <= yAxisSplit; i++) {
        var y = startY + eachSpacing * i;
        var value = maxRange - (range * i / yAxisSplit);
        
        context.beginPath();
        context.font = config.fontSize + 'px sans-serif';
        context.fillStyle = '#666666';
        var formattedValue = opts.yAxis.format ? opts.yAxis.format(value) : value.toFixed(0);
        context.fillText(formattedValue, config.padding, y + 6);
        context.closePath();

        // 绘制网格线
        context.beginPath();
        context.strokeStyle = '#cccccc';
        context.lineWidth = 1;
        context.moveTo(startX, y);
        context.lineTo(endX, y);
        context.stroke();
        context.closePath();
    }
}

// 绘制X轴
function drawXAxis(categories, opts, config, context) {
    var spacingValid = opts.width - 2 * config.padding - config.yAxisWidth;
    var eachSpacing = spacingValid / categories.length;

    var startX = config.padding + config.yAxisWidth;
    var endX = opts.width - config.padding;
    var startY = opts.height - config.padding - config.xAxisHeight - config.legendHeight;

    context.beginPath();
    context.strokeStyle = '#cccccc';
    context.lineWidth = 1;
    context.moveTo(startX, startY);
    context.lineTo(endX, startY);
    context.stroke();
    context.closePath();

    categories.forEach(function(item, index) {
        var offset = eachSpacing / 2;
        
        context.beginPath();
        context.font = config.fontSize + 'px sans-serif';
        context.fillStyle = '#666666';
        context.save();
        context.translate(startX + index * eachSpacing + offset, startY + config.xAxisHeight - 5);
        context.rotate(-Math.PI / 4);
        context.fillText(item, 0, 0);
        context.restore();
        context.closePath();
    });
}

// 标准化日期格式
function standardizeDate(dateStr) {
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
}

module.exports = function (opts) {
    opts.title = opts.title || {};
    opts.subtitle = opts.subtitle || {};
    opts.yAxis = opts.yAxis || {};
    opts.yAxis.format = opts.yAxis.format || function (val) { return val; };
    opts.yAxis.min = opts.yAxis.min || 0;
    opts.yAxis.max = opts.yAxis.max || 0;
    opts.yAxis.title = opts.yAxis.title || '';

    var context = opts.context;
    
    // 创建图表实例
    const chart = {
        touchHandler: function(e) {
            handleTouch(opts, config, context, e);
        }
    };

    drawCharts('line', opts, config, context);
    return chart;
}; 