/* ========================================
   个人数据仪表盘 - 图表渲染模块
   统一管理所有 ECharts 图表
   ======================================== */

// 通用 ECharts 主题色 (升级配色)
const Colors = {
    primary: '#6366F1',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
    purple: '#8B5CF6',
    palette: ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#14B8A6']
};

// 存储所有图表实例，用于 resize 和 dispose
const chartInstances = {};

/**
 * 创建或更新图表
 */
function renderChart(containerId, option) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 如果已有实例，先销毁
    if (chartInstances[containerId]) {
        chartInstances[containerId].dispose();
    }

    const chart = echarts.init(container);
    chart.setOption(option);
    chartInstances[containerId] = chart;
    return chart;
}

/**
 * 通用折线图配置 (升级版)
 */
function createLineOption(xData, yData, name, color) {
    return {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: [12, 16],
            textStyle: { color: '#E2E8F0', fontSize: 13 },
            extraCssText: 'border-radius: 12px; backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0,0,0,0.3);'
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: {
            type: 'category',
            data: xData,
            boundaryGap: false,
            axisLine: { lineStyle: { color: '#CBD5E1' } },
            axisLabel: { color: '#64748B', fontWeight: 500 }
        },
        yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
            axisLabel: { color: '#64748B', fontWeight: 500 }
        },
        series: [{
            name: name,
            type: 'line',
            data: yData,
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: { color: color, width: 3, shadowBlur: 8, shadowColor: color + '40' },
            itemStyle: {
                color: color,
                borderColor: '#fff',
                borderWidth: 2,
                shadowBlur: 6,
                shadowColor: color + '40'
            },
            areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: color + '28' },
                    { offset: 1, color: color + '03' }
                ])
            }
        }]
    };
}

/**
 * 通用饼图配置 (升级版)
 */
function createPieOption(data, title) {
    return {
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: [12, 16],
            textStyle: { color: '#E2E8F0', fontSize: 13 },
            extraCssText: 'border-radius: 12px; backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0,0,0,0.3);',
            formatter: '{b}: {c} ({d}%)'
        },
        legend: {
            bottom: '3%',
            textStyle: { color: '#64748B', fontWeight: 500 },
            itemWidth: 10,
            itemHeight: 10,
            itemGap: 16
        },
        series: [{
            type: 'pie',
            radius: ['48%', '72%'],
            center: ['50%', '48%'],
            avoidLabelOverlap: false,
            itemStyle: {
                borderRadius: 8,
                borderColor: 'transparent',
                borderWidth: 3,
                shadowBlur: 8,
                shadowColor: 'rgba(0,0,0,0.08)'
            },
            label: { show: false },
            emphasis: {
                scaleSize: 8,
                label: {
                    show: true,
                    fontSize: 18,
                    fontWeight: 'bold'
                },
                itemStyle: {
                    shadowBlur: 20,
                    shadowColor: 'rgba(0,0,0,0.2)'
                }
            },
            data: data
        }]
    };
}

// ========================================
// 总览页图表
// ========================================

/**
 * 总览 - 支出趋势
 */
function renderOverviewExpense() {
    const data = loadData();
    const trend = getMonthlyTrend(data.finance, 'expense', 6);
    const option = createLineOption(
        trend.map(t => t.month),
        trend.map(t => t.value),
        '支出金额',
        Colors.danger
    );
    option.yAxis.axisLabel = { color: '#64748B', formatter: '¥{value}' };
    option.tooltip.valueFormatter = value => '¥' + value;
    renderChart('overviewExpenseChart', option);
}

/**
 * 总览 - 学习时长趋势
 */
function renderOverviewStudy() {
    const data = loadData();
    const trend = getMonthlyTrend(data.study, 'study', 6);
    const option = createLineOption(
        trend.map(t => t.month),
        trend.map(t => t.value),
        '学习时长',
        Colors.success
    );
    option.yAxis.axisLabel = { color: '#64748B', formatter: '{value}h' };
    option.tooltip.valueFormatter = value => value + 'h';
    renderChart('overviewStudyChart', option);
}

/**
 * 总览 - 本月消费分类饼图
 */
function renderOverviewPie() {
    const stats = getFinanceStats();
    const categoryData = {};
    stats.records
        .filter(r => r.type === 'expense')
        .forEach(r => {
            categoryData[r.category] = (categoryData[r.category] || 0) + r.amount;
        });

    const pieData = Object.entries(categoryData)
        .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
        .sort((a, b) => b.value - a.value);

    const option = createPieOption(pieData, '本月消费分类');
    option.series[0].data = pieData.map((item, i) => ({
        ...item,
        itemStyle: { color: Colors.palette[i % Colors.palette.length] }
    }));
    renderChart('overviewPieChart', option);
}

// ========================================
// 记账页图表
// ========================================

function renderFinanceTrend() {
    const data = loadData();
    const expenseTrend = getMonthlyTrend(data.finance, 'expense', 6);
    const incomeTrend = getMonthlyTrend(data.finance, 'income', 6);

    const option = {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: [12, 16],
            textStyle: { color: '#E2E8F0', fontSize: 13 },
            extraCssText: 'border-radius: 12px; backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0,0,0,0.3);'
        },
        legend: {
            data: ['支出', '收入'],
            top: 0,
            textStyle: { color: '#64748B', fontWeight: 500 }
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
        xAxis: {
            type: 'category',
            data: expenseTrend.map(t => t.month),
            axisLabel: { color: '#64748B', fontWeight: 500 }
        },
        yAxis: {
            type: 'value',
            axisLabel: { color: '#64748B', formatter: '¥{value}', fontWeight: 500 },
            splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } }
        },
        series: [
            {
                name: '支出',
                type: 'bar',
                data: expenseTrend.map(t => t.value),
                itemStyle: {
                    borderRadius: [8, 8, 0, 0],
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#F87171' },
                        { offset: 1, color: '#EF4444' }
                    ])
                },
                barWidth: '35%',
                emphasis: {
                    itemStyle: { shadowBlur: 10, shadowColor: 'rgba(239,68,68,0.3)' }
                }
            },
            {
                name: '收入',
                type: 'line',
                data: incomeTrend.map(t => t.value),
                smooth: true,
                symbol: 'circle',
                symbolSize: 10,
                lineStyle: { color: Colors.success, width: 3, shadowBlur: 8, shadowColor: '#10B98140' },
                itemStyle: {
                    color: Colors.success,
                    borderColor: '#fff',
                    borderWidth: 2,
                    shadowBlur: 6,
                    shadowColor: '#10B98140'
                }
            }
        ]
    };
    renderChart('financeTrendChart', option);
}

function renderFinancePie() {
    const stats = getFinanceStats();
    const categoryData = {};
    stats.records
        .filter(r => r.type === 'expense')
        .forEach(r => {
            categoryData[r.category] = (categoryData[r.category] || 0) + r.amount;
        });

    const pieData = Object.entries(categoryData)
        .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
        .sort((a, b) => b.value - a.value);

    const option = createPieOption(pieData, '支出分类占比');
    option.series[0].data = pieData.map((item, i) => ({
        ...item,
        itemStyle: { color: Colors.palette[i % Colors.palette.length] }
    }));
    renderChart('financePieChart', option);
}

// ========================================
// 学习页图表
// ========================================

function renderStudyTrend() {
    const data = loadData();
    const trend = getMonthlyTrend(data.study, 'study', 6);
    const option = createLineOption(
        trend.map(t => t.month),
        trend.map(t => t.value),
        '学习时长',
        Colors.success
    );
    option.yAxis.axisLabel = { color: '#64748B', formatter: '{value}h' };
    option.tooltip.valueFormatter = value => value + 'h';
    renderChart('studyTrendChart', option);
}

function renderStudyPie() {
    const data = loadData();
    const month = getCurrentMonth();
    const year = getCurrentYear();

    const monthRecords = data.study.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    const subjectData = {};
    monthRecords.forEach(r => {
        subjectData[r.subject] = (subjectData[r.subject] || 0) + r.duration;
    });

    const pieData = Object.entries(subjectData)
        .map(([name, value]) => ({ name, value: Math.round(value * 10) / 10 }))
        .sort((a, b) => b.value - a.value);

    const option = createPieOption(pieData, '学习科目分布');
    option.series[0].data = pieData.map((item, i) => ({
        ...item,
        itemStyle: { color: Colors.palette[i % Colors.palette.length] }
    }));
    renderChart('studyPieChart', option);
}

function renderStudyHeatmap() {
    const data = loadData();
    const year = getCurrentYear();

    // 获取过去一年的学习记录
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const studyRecords = data.study.filter(r => new Date(r.date) >= oneYearAgo);

    // 按日期汇总学习时长
    const dailyHours = {};
    studyRecords.forEach(r => {
        dailyHours[r.date] = (dailyHours[r.date] || 0) + r.duration;
    });

    // 生成热力图数据
    const heatmapData = [];
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const hours = dailyHours[dateStr] || 0;
        heatmapData.push([dateStr, hours]);
    }

    const option = {
        tooltip: {
            position: 'top',
            backgroundColor: '#1E293B',
            borderColor: '#334155',
            textStyle: { color: '#E2E8F0' },
            formatter: params => `${params.data[0]}<br/>学习 ${params.data[1]} 小时`
        },
        visualMap: {
            min: 0,
            max: 8,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            inRange: { color: ['#ECFDF5', '#A7F3D0', '#6EE7B7', '#34D399', '#10B981'] },
            textStyle: { color: '#64748B', fontWeight: 500 }
        },
        calendar: {
            top: 20,
            left: 40,
            right: 20,
            range: [startDate.toISOString().split('T')[0], now.toISOString().split('T')[0]],
            cellSize: ['auto', 16],
            yearLabel: { show: true },
            monthLabel: { color: '#64748B' },
            dayLabel: { color: '#94A3B8' },
            splitLine: { lineStyle: { color: '#F1F5F9' } },
            itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 3 }
        },
        series: [{
            type: 'heatmap',
            coordinateSystem: 'calendar',
            data: heatmapData,
            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowColor: 'rgba(0,0,0,0.2)'
                }
            }
        }]
    };
    renderChart('studyHeatmapChart', option);
}

// ========================================
// 健康页图表
// ========================================

function renderHealthTrend() {
    const data = loadData();
    const trend = getMonthlyTrend(data.health, 'exercise', 6);
    const option = createLineOption(
        trend.map(t => t.month),
        trend.map(t => t.value),
        '运动次数',
        Colors.info
    );
    option.yAxis.axisLabel = { color: '#64748B', formatter: '{value}次' };
    option.tooltip.valueFormatter = value => value + '次';
    renderChart('healthTrendChart', option);
}

function renderHealthPie() {
    const data = loadData();
    const month = getCurrentMonth();
    const year = getCurrentYear();

    const monthRecords = data.health.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    const typeData = {};
    monthRecords.forEach(r => {
        typeData[r.exerciseType] = (typeData[r.exerciseType] || 0) + 1;
    });

    const pieData = Object.entries(typeData)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

    const option = createPieOption(pieData, '运动类型分布');
    option.series[0].data = pieData.map((item, i) => ({
        ...item,
        itemStyle: { color: Colors.palette[i % Colors.palette.length] }
    }));
    renderChart('healthPieChart', option);
}

// ========================================
// 进度环形图
// ========================================

function createProgressRing(containerId, percent, color, label) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (chartInstances[containerId]) {
        chartInstances[containerId].dispose();
    }

    const chart = echarts.init(container);
    const option = {
        series: [{
            type: 'gauge',
            startAngle: 210,
            endAngle: -30,
            center: ['50%', '52%'],
            radius: '88%',
            min: 0,
            max: 100,
            splitNumber: 10,
            axisLine: {
                show: true,
                lineStyle: {
                    width: 20,
                    color: [
                        [percent / 100, color],
                        [1, 'rgba(0,0,0,0.04)']
                    ]
                }
            },
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: {
                fontSize: 28,
                fontWeight: 800,
                color: color,
                formatter: '{value}%',
                offsetCenter: [0, '38%'],
                fontFamily: 'Inter, sans-serif'
            },
            title: {
                offsetCenter: [0, '78%'],
                fontSize: 13,
                color: '#64748B',
                fontWeight: 600
            },
            data: [{ value: Math.min(percent, 100), name: label }]
        }]
    };
    chart.setOption(option);
    chartInstances[containerId] = chart;
}

// ========================================
// BMI 趋势图
// ========================================

function renderBMITrend() {
    const settings = getSettings();
    const weightLog = settings.weightLog || [];

    if (weightLog.length === 0) {
        const container = document.getElementById('bmiTrendChart');
        if (container && chartInstances['bmiTrendChart']) {
            chartInstances['bmiTrendChart'].dispose();
            delete chartInstances['bmiTrendChart'];
        }
        return;
    }

    const option = createLineOption(
        weightLog.map(w => w.date),
        weightLog.map(w => w.bmi),
        'BMI',
        Colors.purple
    );
    option.yAxis.min = value => Math.floor(value - 2);
    option.yAxis.max = value => Math.ceil(value + 2);
    option.series[0].lineStyle.color = Colors.purple;
    option.series[0].itemStyle.color = Colors.purple;
    option.series[0].areaStyle.color = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: '#8B5CF633' },
        { offset: 1, color: '#8B5CF605' }
    ]);
    // 添加正常范围带
    option.series.push({
        name: '正常范围',
        type: 'line',
        data: weightLog.map(() => 18.5),
        lineStyle: { color: '#10B98133', type: 'dashed', width: 1 },
        itemStyle: { color: '#10B98133' },
        symbol: 'none'
    });
    option.series.push({
        name: '正常上限',
        type: 'line',
        data: weightLog.map(() => 24),
        lineStyle: { color: '#10B98133', type: 'dashed', width: 1 },
        itemStyle: { color: '#10B98133' },
        symbol: 'none'
    });
    option.legend = { data: ['BMI', '正常下限', '正常上限'], top: 0, textStyle: { color: '#64748B' } };
    option.grid = { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true };

    renderChart('bmiTrendChart', option);
}

// ========================================
// 睡眠图表
// ========================================

function renderSleepChart() {
    const settings = getSettings();
    const sleepLog = settings.sleepLog || [];

    if (sleepLog.length === 0) {
        ['sleepDurationChart', 'sleepQualityChart'].forEach(id => {
            if (chartInstances[id]) {
                chartInstances[id].dispose();
                delete chartInstances[id];
            }
        });
        return;
    }

    const recent = sleepLog.slice(-14);

    // 时长柱状图
    const durationOption = {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: [12, 16],
            textStyle: { color: '#E2E8F0', fontSize: 13 },
            extraCssText: 'border-radius: 12px; backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0,0,0,0.3);'
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: {
            type: 'category',
            data: recent.map(s => s.date.slice(5)),
            axisLabel: { color: '#64748B', fontWeight: 500 }
        },
        yAxis: {
            type: 'value',
            name: '小时',
            min: 0,
            max: 12,
            axisLabel: { color: '#64748B', fontWeight: 500 },
            splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } }
        },
        series: [{
            type: 'bar',
            data: recent.map(s => s.hours),
            itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: '#A78BFA' },
                    { offset: 1, color: '#7C3AED' }
                ]),
                borderRadius: [8, 8, 0, 0],
                shadowBlur: 6,
                shadowColor: 'rgba(139, 92, 246, 0.3)'
            },
            emphasis: {
                itemStyle: { shadowBlur: 12, shadowColor: 'rgba(139, 92, 246, 0.4)' }
            },
            markLine: {
                silent: true,
                symbol: 'none',
                data: [{ yAxis: 8, label: { formatter: '推荐 8h', fontSize: 12, color: '#10B981', fontWeight: 600 }, lineStyle: { color: '#10B981', type: 'dashed', width: 2 } }]
            }
        }]
    };
    renderChart('sleepDurationChart', durationOption);

    // 质量分布饼图
    const qualityCount = {};
    recent.forEach(s => {
        qualityCount[s.quality] = (qualityCount[s.quality] || 0) + 1;
    });
    const pieData = Object.entries(qualityCount).map(([name, value]) => ({ name, value }));

    const qualityColors = { '优秀': '#10B981', '良好': '#3B82F6', '一般': '#F59E0B', '差': '#EF4444' };
    const option = createPieOption(pieData, '睡眠质量分布');
    option.series[0].data = pieData.map(item => ({
        ...item,
        itemStyle: { color: qualityColors[item.name] || Colors.palette[0] }
    }));
    renderChart('sleepQualityChart', option);
}

// ========================================
// 习惯热力图
// ========================================

function renderHabitsHeatmap(containerId, habitName) {
    const data = loadData();
    if (!data.settings || !data.settings.habits) return;

    const dates = data.settings.habits[habitName] || [];
    const dateSet = new Set(dates);

    const heatmapData = [];
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        heatmapData.push([dateStr, dateSet.has(dateStr) ? 1 : 0]);
    }

    const option = {
        tooltip: {
            position: 'top',
            backgroundColor: '#1E293B',
            borderColor: '#334155',
            textStyle: { color: '#E2E8F0' },
            formatter: params => `${params.data[0]}<br/>${habitName}: ${params.data[1] ? '✅ 已打卡' : '❌ 未打卡'}`
        },
        visualMap: {
            min: 0,
            max: 1,
            calculable: false,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            inRange: { color: ['#F1F5F9', '#6366F1'] },
            show: false
        },
        calendar: {
            top: 15,
            left: 30,
            right: 15,
            range: [startDate.toISOString().split('T')[0], now.toISOString().split('T')[0]],
            cellSize: ['auto', 13],
            yearLabel: { show: true },
            monthLabel: { color: '#64748B' },
            dayLabel: { color: '#94A3B8', firstDay: 1 },
            splitLine: { lineStyle: { color: '#F1F5F9' } },
            itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 3 }
        },
        series: [{
            type: 'heatmap',
            coordinateSystem: 'calendar',
            data: heatmapData
        }]
    };
    renderChart(containerId, option);
}

// ========================================
// 对比图表
// ========================================

function renderCompareCharts(month1, month2) {
    const data = loadData();
    const [y1, m1] = month1.split('-').map(Number);
    const [y2, m2] = month2.split('-').map(Number);

    const getMonthData = (year, month, arr, type) => {
        return arr.filter(r => {
            const d = new Date(r.date);
            return d.getMonth() + 1 === month && d.getFullYear() === year;
        });
    };

    // 支出对比
    const exp1 = getMonthData(y1, m1, data.finance, 'expense')
        .filter(r => r.type === 'expense')
        .reduce((s, r) => s + r.amount, 0);
    const exp2 = getMonthData(y2, m2, data.finance, 'expense')
        .filter(r => r.type === 'expense')
        .reduce((s, r) => s + r.amount, 0);

    // 学习对比
    const stu1 = getMonthData(y1, m1, data.study).reduce((s, r) => s + r.duration, 0);
    const stu2 = getMonthData(y2, m2, data.study).reduce((s, r) => s + r.duration, 0);

    // 运动对比
    const ex1 = getMonthData(y1, m1, data.health).length;
    const ex2 = getMonthData(y2, m2, data.health).length;

    const option = {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: [12, 16],
            textStyle: { color: '#E2E8F0', fontSize: 13 },
            extraCssText: 'border-radius: 12px; backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0,0,0,0.3);'
        },
        legend: {
            data: [month1, month2],
            top: 0,
            textStyle: { color: '#64748B', fontWeight: 500 }
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
        xAxis: {
            type: 'category',
            data: ['支出(元)', '学习(h)', '运动(次)'],
            axisLabel: { color: '#64748B', fontWeight: 500 }
        },
        yAxis: {
            type: 'value',
            axisLabel: { color: '#64748B', fontWeight: 500 },
            splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } }
        },
        series: [
            {
                name: month1,
                type: 'bar',
                data: [exp1, stu1, ex1],
                itemStyle: {
                    borderRadius: [8, 8, 0, 0],
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#818CF8' },
                        { offset: 1, color: '#6366F1' }
                    ]),
                    shadowBlur: 6,
                    shadowColor: 'rgba(99,102,241,0.3)'
                },
                barWidth: '35%',
                emphasis: {
                    itemStyle: { shadowBlur: 12, shadowColor: 'rgba(99,102,241,0.4)' }
                }
            },
            {
                name: month2,
                type: 'bar',
                data: [exp2, stu2, ex2],
                itemStyle: {
                    borderRadius: [8, 8, 0, 0],
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#34D399' },
                        { offset: 1, color: '#10B981' }
                    ]),
                    shadowBlur: 6,
                    shadowColor: 'rgba(16,185,129,0.3)'
                },
                barWidth: '35%',
                emphasis: {
                    itemStyle: { shadowBlur: 12, shadowColor: 'rgba(16,185,129,0.4)' }
                }
            }
        ]
    };
    renderChart('compareChart', option);
}

/**
 * 调整所有图表大小
 */
function resizeAllCharts() {
    Object.values(chartInstances).forEach(chart => chart.resize());
}

/**
 * 销毁所有图表
 */
function disposeAllCharts() {
    Object.values(chartInstances).forEach(chart => chart.dispose());
    for (const key in chartInstances) {
        delete chartInstances[key];
    }
}
